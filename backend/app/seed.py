import importlib
import importlib.util
import pkgutil
import re
import secrets
import sys
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import pyotp
from sqlalchemy import select, text
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

import app.modulos
from app.core.banco import Base, SessaoLocal
from app.modulos.autenticacao import servico as autenticacao
from app.modulos.canal.modelos import MensagemCaixaSaida
from app.modulos.conta.esquemas import ChavePixEntrada, ContaBancoEntrada
from app.modulos.identidade import servico as identidade_servico
from app.modulos.identidade.esquemas import IdentidadeEntrada
from app.modulos.identidade.modelos import (
    CamadaVerificacao,
    Identidade,
    ResultadoVerificacao,
    StatusIdentidade,
    TipoCanal,
)
from app.modulos.integracao import servico as integracao
from app.modulos.integracao.modelos import DestinoWebhook, Webhook
from app.provedores.interfaces import Provedores
from app.provedores.simulados.cenarios import CHAVE_ALEATORIA_HORIZONTE
from app.provedores.simulados.provedores import criar_provedores_simulados

# O TRUNCATE precisa de todas as tabelas no metadata, e não só das que o seed usa.
for modulo in pkgutil.iter_modules(app.modulos.__path__):
    nome_modelos = f"app.modulos.{modulo.name}.modelos"
    if importlib.util.find_spec(nome_modelos) is not None:
        importlib.import_module(nome_modelos)

# Fixo para um único cadastro no app autenticador servir às quatro contas da demo.
SEGREDO_TOTP_DEMO = autenticacao.SEGREDO_TOTP_DEMO


@dataclass(frozen=True)
class Cenario:
    cnpj: str
    nome: str
    cpf: str
    email: str
    conta_inicial: ChavePixEntrada | ContaBancoEntrada


# Os mesmos quatro cenários do README; cada um anda pelo fluxo real até onde ele deixa.
CENARIOS = (
    Cenario(
        "11222333000181",
        "Ana Souza",
        "12345678909",
        "ana@horizonte.exemplo.com.br",
        ChavePixEntrada(tipo="chave_pix", chave=CHAVE_ALEATORIA_HORIZONTE),
    ),
    Cenario(
        "22333444000181",
        "Bruno Lima",
        "98765432100",
        "bruno@valeverde.exemplo.com.br",
        ChavePixEntrada(tipo="chave_pix", chave="22333444000181"),
    ),
    Cenario(
        "33444555000181",
        "Carlos Pereira",
        "11144477735",
        "carlos@pontocerto.exemplo.com.br",
        ChavePixEntrada(tipo="chave_pix", chave="33444555000181"),
    ),
    Cenario(
        "44555666000181",
        "Daniela Costa",
        "22233344405",
        "daniela@aurora.exemplo.com.br",
        ContaBancoEntrada(tipo="conta", banco="341", agencia="4321", numero="98765-4"),
    ),
)


def limpar_tabelas(sessao: Session) -> None:
    tabelas = ", ".join(f'"{tabela.name}"' for tabela in Base.metadata.sorted_tables)
    sessao.execute(text(f"TRUNCATE TABLE {tabelas} RESTART IDENTITY CASCADE"))


def ler_codigo_enviado(sessao: Session, destino: str) -> str:
    """O código em claro só existe na caixa de saída, como na tela do cadastro."""
    corpo = sessao.scalars(
        select(MensagemCaixaSaida.corpo)
        .where(MensagemCaixaSaida.destino == destino)
        .order_by(MensagemCaixaSaida.criada_em.desc())
        .limit(1)
    ).one()
    encontrado = re.search(r"\b\d{6}\b", corpo)
    assert encontrado is not None, f"Mensagem sem código: {corpo!r}"
    return encontrado.group()


def registrar_totp_demo(sessao: Session, identidade: Identidade) -> None:
    autenticacao.iniciar_registro_totp(sessao, identidade.id, identidade.cnpj)
    representante = autenticacao.obter_representante_da_identidade(
        sessao, identidade.id
    )
    representante.totp_segredo_cifrado = SEGREDO_TOTP_DEMO
    sessao.flush()
    autenticacao.confirmar_registro_totp(
        sessao, identidade.id, pyotp.TOTP(SEGREDO_TOTP_DEMO).now()
    )
    # Libera o código atual para o login logo após o seed.
    representante.totp_ultimo_passo = None
    sessao.flush()


def aprovada(
    sessao: Session, identidade: Identidade, camada: CamadaVerificacao
) -> bool:
    ultima = identidade_servico.ultimas_verificacoes(sessao, identidade.id)[camada]
    return ultima is not None and ultima.resultado == ResultadoVerificacao.aprovada


def percorrer(sessao: Session, cenario: Cenario, provedores: Provedores) -> Identidade:
    """Cadastro → canal (empresa e QSA) → TOTP → prova de vida → conta inicial,
    parando onde o próprio fluxo para."""
    identidade = identidade_servico.iniciar_identidade(
        sessao,
        IdentidadeEntrada(
            cnpj=cenario.cnpj,
            nome=cenario.nome,
            cpf=cenario.cpf,
            email=cenario.email,
            canal_tipo=TipoCanal.email,
            canal_destino=cenario.email,
        ),
        provedores.consulta_cnpj,
    )
    identidade_servico.confirmar_canal(
        sessao,
        identidade.id,
        identidade.id,
        ler_codigo_enviado(sessao, cenario.email),
        provedores.consulta_cnpj,
    )
    registrar_totp_demo(sessao, identidade)
    if identidade.status == StatusIdentidade.em_revisao:
        return identidade
    identidade_servico.verificar_prova_de_vida(
        sessao, identidade.id, identidade.id, provedores.prova_de_vida
    )
    if not aprovada(sessao, identidade, CamadaVerificacao.prova_de_vida):
        return identidade
    identidade_servico.verificar_conta_inicial(
        sessao,
        identidade.id,
        identidade.id,
        cenario.conta_inicial,
        provedores.titularidade,
    )
    if identidade.status == StatusIdentidade.ativa:
        mockar_integracoes(sessao, identidade)
    return identidade


# Domínios fictícios: o botão "Testar" do painel vai registrar falha (status 0).
WEBHOOKS_DEMO = (
    (DestinoWebhook.erp, "https://erp.horizonte.exemplo.com.br/webhooks/idtrust", 200),
    (DestinoWebhook.crm, "https://crm.horizonte.exemplo.com.br/api/idtrust", 503),
)


def mockar_integracoes(sessao: Session, identidade: Identidade) -> None:
    """Chave pela regra real; webhooks direto no banco, porque salvar_webhook
    resolve o DNS da URL e os domínios da demo não existem. Não sobrescreve o
    que já existe."""
    if integracao.chave_vigente(sessao, identidade.id) is None:
        integracao.gerar_chave(sessao, identidade.id)
    existentes = {w.destino for w in integracao.listar_webhooks(sessao, identidade.id)}
    agora = datetime.now(UTC)
    for indice, (destino, url, status) in enumerate(WEBHOOKS_DEMO):
        if destino in existentes:
            continue
        sessao.add(
            Webhook(
                identidade_id=identidade.id,
                destino=destino,
                url=url,
                segredo_cifrado="whsec_" + secrets.token_urlsafe(24),
                ultimo_envio_em=agora - timedelta(hours=2 + 20 * indice),
                ultimo_status=status,
            )
        )
    sessao.flush()


def descrever(sessao: Session, identidade: Identidade) -> str:
    ultimas = identidade_servico.ultimas_verificacoes(sessao, identidade.id)
    camadas = " · ".join(
        f"{camada.value}={v.resultado.value if v else '—'}"
        for camada, v in ultimas.items()
    )
    return (
        f"{identidade.cnpj}  {identidade.razao_social:<28} "
        f"{identidade.status.value:<15} {camadas}"
    )


def main(com_cenarios: bool, se_vazio: bool = False) -> None:
    provedores = criar_provedores_simulados()
    try:
        with SessaoLocal() as sessao, sessao.begin():
            if se_vazio and sessao.scalar(select(Identidade.id).limit(1)) is not None:
                print("Banco já tem identidades: seed ignorado.")
                return
            limpar_tabelas(sessao)
            identidades = (
                [percorrer(sessao, c, provedores) for c in CENARIOS]
                if com_cenarios
                else []
            )
            linhas = [descrever(sessao, i) for i in identidades]
    except ProgrammingError as erro:
        raise SystemExit(
            'Tabelas ausentes. Rode "uv run alembic upgrade head" antes do seed.'
        ) from erro
    except OperationalError as erro:
        raise SystemExit(
            'Banco indisponível. Suba o Postgres com "docker compose up -d db".'
        ) from erro
    if not com_cenarios:
        print("Banco limpo: as contas são criadas pelo cadastro.")
        return
    print("Banco recriado com os quatro cenários:\n")
    print("\n".join(linhas))
    uri = pyotp.TOTP(SEGREDO_TOTP_DEMO).provisioning_uri(
        name="Demo", issuer_name="Id Trust"
    )
    print(
        f"\nEntre em /entrar com o CNPJ e o código do app autenticador "
        f"(segredo {SEGREDO_TOTP_DEMO}, o mesmo para todas):\n{uri}"
    )


if __name__ == "__main__":
    # Sem a flag o banco fica vazio: na demo, o representante cria a identidade.
    # --se-vazio é o do start do container: o redeploy não apaga dados.
    main(
        com_cenarios="--cenarios" in sys.argv[1:],
        se_vazio="--se-vazio" in sys.argv[1:],
    )
