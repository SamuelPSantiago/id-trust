import json
import re
import unicodedata
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.documentos import cnpj_valido
from app.core.erros import ErroDominio, NaoEncontrado, SemPermissao
from app.modulos.autenticacao import servico as autenticacao
from app.modulos.canal import servico as canal
from app.modulos.conta import servico as conta
from app.modulos.conta.modelos import ContaBancaria
from app.modulos.identidade.esquemas import (
    IdentidadeEntrada,
    LinhaLoteEntrada,
    LinhaLoteSaida,
)
from app.modulos.identidade.modelos import (
    CamadaVerificacao,
    Identidade,
    ResultadoVerificacao,
    StatusIdentidade,
    Verificacao,
)
from app.modulos.integracao.servico import normalizar_chave_pix, normalizar_conta
from app.modulos.trilha import servico as trilha
from app.provedores.interfaces import (
    ConsultaCnpj,
    ProvaDeVida,
    SituacaoCadastral,
    SocioQsa,
    StatusProvaDeVida,
    TitularidadeConta,
)

FONTE_CNPJ_NAO_ENCONTRADO = "Consulta de CNPJ: CNPJ não encontrado"
FONTE_STATUS = "Id Trust: cálculo do status"
MOTIVO_PROVA_DE_VIDA = "Verificação do representante no Id Trust"

RESULTADO_PROVA_DE_VIDA = {
    StatusProvaDeVida.autorizada: ResultadoVerificacao.aprovada,
    StatusProvaDeVida.pendente: ResultadoVerificacao.pendente,
    StatusProvaDeVida.negada: ResultadoVerificacao.reprovada,
    StatusProvaDeVida.cancelada: ResultadoVerificacao.reprovada,
}


class CnpjJaTemIdentidade(ErroDominio):
    status_http = 409
    codigo = "cnpj_ja_tem_identidade"

    def __init__(self) -> None:
        super().__init__("Este CNPJ já tem uma identidade no Id Trust.")


class CnpjNaoEncontrado(ErroDominio):
    status_http = 400
    codigo = "cnpj_nao_encontrado"

    def __init__(self) -> None:
        super().__init__("Não encontramos este CNPJ na Receita Federal.")


class CanalJaConfirmado(ErroDominio):
    status_http = 409
    codigo = "canal_ja_confirmado"

    def __init__(self) -> None:
        super().__init__("O canal desta identidade já foi confirmado.")


class CanalNaoConfirmado(ErroDominio):
    status_http = 409
    codigo = "canal_nao_confirmado"

    def __init__(self) -> None:
        super().__init__("Confirme o canal antes de seguir com a verificação.")


class EtapaAnteriorPendente(ErroDominio):
    status_http = 409
    codigo = "etapa_anterior_pendente"

    def __init__(self) -> None:
        super().__init__("Conclua a etapa anterior da verificação antes desta.")


class FatorNaoRegistrado(ErroDominio):
    status_http = 409
    codigo = "fator_nao_registrado"

    def __init__(self) -> None:
        super().__init__(
            "Proteja o acesso com uma passkey ou um app autenticador antes da "
            "prova de vida."
        )


class CamadaJaAprovada(ErroDominio):
    status_http = 409
    codigo = "camada_ja_aprovada"

    def __init__(self) -> None:
        super().__init__("Esta etapa da verificação já foi aprovada.")


def iniciar_identidade(
    sessao: Session, dados: IdentidadeEntrada, consulta_cnpj: ConsultaCnpj
) -> Identidade:
    existente = sessao.scalar(
        select(Identidade.id).where(Identidade.cnpj == dados.cnpj)
    )
    if existente is not None:
        raise CnpjJaTemIdentidade()
    empresa = consulta_cnpj.consultar(dados.cnpj)
    if empresa is None:
        raise CnpjNaoEncontrado()
    identidade = Identidade(
        cnpj=dados.cnpj,
        razao_social=empresa.razao_social,
        status=StatusIdentidade.em_verificacao,
        canal_tipo=dados.canal_tipo,
        canal_original=dados.canal_destino,
    )
    sessao.add(identidade)
    try:
        sessao.flush()
    except IntegrityError as erro:
        raise CnpjJaTemIdentidade() from erro
    autenticacao.criar_representante(
        sessao, identidade.id, dados.nome, dados.cpf, dados.email
    )
    canal.enviar_codigo(
        sessao,
        identidade.id,
        identidade.canal_original,
        canal.FINALIDADE_CONFIRMAR_CANAL,
    )
    return identidade


def obter_cadastro(sessao: Session, identidade_id: UUID) -> Identidade:
    identidade = sessao.get(Identidade, identidade_id)
    if identidade is None:
        raise NaoEncontrado("Nenhum cadastro em andamento neste navegador.")
    return identidade


def buscar_identidade_por_cnpj(sessao: Session, cnpj: str) -> Identidade | None:
    return sessao.scalar(select(Identidade).where(Identidade.cnpj == cnpj))


def fator_registrado(sessao: Session, identidade_id: UUID) -> bool:
    return autenticacao.tem_fator(sessao, identidade_id)


def obter_cadastro_pendente(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID
) -> Identidade:
    identidade = obter_identidade_do_navegador(
        sessao, identidade_id, cadastro_id, travar=True
    )
    if identidade.canal_confirmado_em is not None:
        raise CanalJaConfirmado()
    return identidade


def confirmar_canal(
    sessao: Session,
    identidade_id: UUID,
    cadastro_id: UUID,
    codigo: str,
    consulta_cnpj: ConsultaCnpj,
) -> tuple[Identidade, canal.ValidacaoCodigo]:
    """Código errado volta como resultado, não exceção: o rollback de uma
    exceção apagaria a tentativa contada e liberaria força bruta.
    Com o código certo, roda as camadas da empresa; se a consulta falhar, tudo é
    desfeito e o código continua valendo."""
    identidade = obter_cadastro_pendente(sessao, identidade_id, cadastro_id)
    validacao = canal.validar_codigo(
        sessao, identidade.id, canal.FINALIDADE_CONFIRMAR_CANAL, codigo
    )
    if validacao.resultado == canal.ResultadoCodigo.confirmado:
        identidade.canal_confirmado_em = datetime.now(UTC)
        sessao.flush()
        verificar_empresa_e_qsa(sessao, identidade, consulta_cnpj)
    return identidade, validacao


def reenviar_codigo(sessao: Session, identidade_id: UUID, cadastro_id: UUID) -> None:
    identidade = obter_cadastro_pendente(sessao, identidade_id, cadastro_id)
    canal.enviar_codigo(
        sessao,
        identidade.id,
        identidade.canal_original,
        canal.FINALIDADE_CONFIRMAR_CANAL,
    )


def normalizar_nome(nome: str) -> str:
    decomposto = unicodedata.normalize("NFKD", nome)
    sem_acentos = "".join(c for c in decomposto if not unicodedata.combining(c))
    return " ".join(sem_acentos.upper().split())


def cpf_consta_no_qsa(nome: str, cpf: str, qsa: tuple[SocioQsa, ...]) -> bool:
    """Dígitos e nome precisam bater no mesmo sócio: a máscara da Receita só
    mostra 6 dígitos, e sozinhos eles não identificam a pessoa."""
    nome_normalizado = normalizar_nome(nome)
    for socio in qsa:
        if socio.cpf_mascarado is None:
            continue
        digitos = re.sub(r"\D", "", socio.cpf_mascarado)
        if (
            len(digitos) == 6
            and digitos == cpf[3:9]
            and normalizar_nome(socio.nome) == nome_normalizado
        ):
            return True
    return False


def registrar_verificacao(
    sessao: Session,
    identidade_id: UUID,
    camada: CamadaVerificacao,
    resultado: ResultadoVerificacao,
    fonte: str,
    referencia_externa: str | None,
    dados: dict[str, str | int | bool | None],
) -> Verificacao:
    verificacao = Verificacao(
        identidade_id=identidade_id,
        camada=camada,
        resultado=resultado,
        fonte=fonte,
        referencia_externa=referencia_externa,
    )
    sessao.add(verificacao)
    sessao.flush()
    trilha.registrar_evento(
        sessao,
        identidade_id,
        tipo="verificacao",
        fonte=fonte,
        resultado=resultado.value,
        ator="sistema",
        dados={"camada": camada.value, "verificacao_id": str(verificacao.id), **dados},
    )
    return verificacao


def ultimas_verificacoes(
    sessao: Session, identidade_id: UUID
) -> dict[CamadaVerificacao, Verificacao | None]:
    ultimas: dict[CamadaVerificacao, Verificacao | None] = dict.fromkeys(
        CamadaVerificacao
    )
    verificacoes = sessao.scalars(
        select(Verificacao)
        .where(Verificacao.identidade_id == identidade_id)
        .order_by(Verificacao.verificada_em.desc())
    )
    for verificacao in verificacoes:
        if ultimas[verificacao.camada] is None:
            ultimas[verificacao.camada] = verificacao
    return ultimas


def calcular_status(sessao: Session, identidade: Identidade) -> StatusIdentidade:
    """Única forma de mudar o status; não existe ativação manual.
    em_revisao volta para em_verificacao quando a etapa reprovada é refeita."""
    if identidade.status not in (
        StatusIdentidade.em_verificacao,
        StatusIdentidade.em_revisao,
    ):
        return identidade.status
    resultados = [
        v.resultado if v is not None else None
        for v in ultimas_verificacoes(sessao, identidade.id).values()
    ]
    if ResultadoVerificacao.reprovada in resultados:
        novo = StatusIdentidade.em_revisao
    elif all(r == ResultadoVerificacao.aprovada for r in resultados):
        novo = StatusIdentidade.ativa
    else:
        novo = StatusIdentidade.em_verificacao
    if novo == identidade.status:
        return novo
    antigo = identidade.status
    identidade.status = novo
    if novo == StatusIdentidade.ativa:
        identidade.ativada_em = datetime.now(UTC)
    sessao.flush()
    trilha.registrar_evento(
        sessao,
        identidade.id,
        tipo="status_alterado",
        fonte=FONTE_STATUS,
        resultado=novo.value,
        ator="sistema",
        dados={"de": antigo.value},
    )
    return novo


def verificar_empresa_e_qsa(
    sessao: Session, identidade: Identidade, consulta_cnpj: ConsultaCnpj
) -> None:
    empresa = consulta_cnpj.consultar(identidade.cnpj)
    if empresa is None:
        for camada in (CamadaVerificacao.empresa, CamadaVerificacao.cpf_no_qsa):
            registrar_verificacao(
                sessao,
                identidade.id,
                camada,
                ResultadoVerificacao.reprovada,
                FONTE_CNPJ_NAO_ENCONTRADO,
                None,
                {},
            )
    else:
        empresa_ativa = empresa.situacao == SituacaoCadastral.ativa
        registrar_verificacao(
            sessao,
            identidade.id,
            CamadaVerificacao.empresa,
            aprovada_ou_reprovada(empresa_ativa),
            empresa.fonte,
            None,
            {"situacao": empresa.situacao.value},
        )
        representante = autenticacao.obter_representante_da_identidade(
            sessao, identidade.id
        )
        socio_encontrado = cpf_consta_no_qsa(
            representante.nome, representante.cpf_cifrado, empresa.qsa
        )
        registrar_verificacao(
            sessao,
            identidade.id,
            CamadaVerificacao.cpf_no_qsa,
            aprovada_ou_reprovada(socio_encontrado),
            empresa.fonte,
            None,
            {"socio_encontrado": socio_encontrado},
        )
    calcular_status(sessao, identidade)


def aprovada_ou_reprovada(aprovada: bool) -> ResultadoVerificacao:
    return ResultadoVerificacao.aprovada if aprovada else ResultadoVerificacao.reprovada


def obter_identidade_do_navegador(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID, *, travar: bool
) -> Identidade:
    if identidade_id != cadastro_id:
        raise SemPermissao("Este cadastro não foi iniciado neste navegador.")
    identidade = sessao.get(Identidade, identidade_id, with_for_update=travar)
    if identidade is None:
        raise SemPermissao("Este cadastro não foi iniciado neste navegador.")
    return identidade


def obter_identidade_em_verificacao(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID
) -> Identidade:
    identidade = obter_identidade_do_navegador(
        sessao, identidade_id, cadastro_id, travar=True
    )
    if identidade.canal_confirmado_em is None:
        raise CanalNaoConfirmado()
    return identidade


def refazer_empresa_e_qsa(
    sessao: Session,
    identidade_id: UUID,
    cadastro_id: UUID,
    consulta_cnpj: ConsultaCnpj,
) -> Identidade:
    """Nova consulta à Receita depois de uma reprovação, por exemplo após o
    QSA ser atualizado."""
    identidade = obter_identidade_em_verificacao(sessao, identidade_id, cadastro_id)
    ultimas = ultimas_verificacoes(sessao, identidade.id)
    if eh_aprovada(ultimas[CamadaVerificacao.empresa]) and eh_aprovada(
        ultimas[CamadaVerificacao.cpf_no_qsa]
    ):
        raise CamadaJaAprovada()
    verificar_empresa_e_qsa(sessao, identidade, consulta_cnpj)
    return identidade


def verificar_prova_de_vida(
    sessao: Session,
    identidade_id: UUID,
    cadastro_id: UUID,
    prova_de_vida: ProvaDeVida,
) -> tuple[Identidade, str | None]:
    """Exige empresa e QSA aprovadas. Pendente não reprova: o representante
    ainda pode concluir no provedor, e a próxima chamada consulta a mesma
    transação. Devolve também a URL onde fazer a prova, se ainda não começou."""
    identidade = obter_identidade_em_verificacao(sessao, identidade_id, cadastro_id)
    if not autenticacao.tem_fator(sessao, identidade.id):
        raise FatorNaoRegistrado()
    ultimas = ultimas_verificacoes(sessao, identidade.id)
    ultima_prova = ultimas[CamadaVerificacao.prova_de_vida]
    if eh_aprovada(ultima_prova):
        raise CamadaJaAprovada()
    if not (
        eh_aprovada(ultimas[CamadaVerificacao.empresa])
        and eh_aprovada(ultimas[CamadaVerificacao.cpf_no_qsa])
    ):
        raise EtapaAnteriorPendente()
    transacao = None
    if (
        ultima_prova is not None
        and ultima_prova.resultado == ResultadoVerificacao.pendente
        and ultima_prova.referencia_externa is not None
    ):
        transacao = prova_de_vida.consultar(ultima_prova.referencia_externa)
    if transacao is None:
        representante = autenticacao.obter_representante_da_identidade(
            sessao, identidade.id
        )
        transacao = prova_de_vida.iniciar(
            representante.cpf_cifrado, MOTIVO_PROVA_DE_VIDA
        )
    registrar_verificacao(
        sessao,
        identidade.id,
        CamadaVerificacao.prova_de_vida,
        RESULTADO_PROVA_DE_VIDA[transacao.status],
        transacao.fonte,
        transacao.id,
        {"transacao_id": transacao.id, "status_provedor": transacao.status.value},
    )
    calcular_status(sessao, identidade)
    return identidade, transacao.url


def verificar_conta_inicial(
    sessao: Session,
    identidade_id: UUID,
    cadastro_id: UUID,
    dados: conta.ContaEntrada,
    titularidade: TitularidadeConta,
) -> Identidade:
    """Exige a prova de vida aprovada. A conta é gravada mesmo reprovada, como
    evidência, mas só vira vigente se o titular for o próprio CNPJ."""
    identidade = obter_identidade_em_verificacao(sessao, identidade_id, cadastro_id)
    ultimas = ultimas_verificacoes(sessao, identidade.id)
    if eh_aprovada(ultimas[CamadaVerificacao.titularidade]):
        raise CamadaJaAprovada()
    if not eh_aprovada(ultimas[CamadaVerificacao.prova_de_vida]):
        raise EtapaAnteriorPendente()
    resultado = conta.registrar_conta_inicial(
        sessao, identidade.id, identidade.cnpj, dados, titularidade
    )
    registrar_verificacao(
        sessao,
        identidade.id,
        CamadaVerificacao.titularidade,
        aprovada_ou_reprovada(resultado.aprovada),
        resultado.fonte,
        None,
        {
            "conta_id": str(resultado.conta_id),
            "versao": resultado.versao,
            "tipo": resultado.tipo.value,
        },
    )
    if resultado.aprovada:
        identidade.conta_vigente_id = resultado.conta_id
        sessao.flush()
    calcular_status(sessao, identidade)
    return identidade


def obter_verificacoes(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID
) -> tuple[Identidade, dict[CamadaVerificacao, Verificacao | None]]:
    identidade = obter_identidade_do_navegador(
        sessao, identidade_id, cadastro_id, travar=False
    )
    return identidade, ultimas_verificacoes(sessao, identidade.id)


def eh_aprovada(verificacao: Verificacao | None) -> bool:
    return (
        verificacao is not None
        and verificacao.resultado == ResultadoVerificacao.aprovada
    )


def conta_confere(linha: LinhaLoteEntrada, conta: ContaBancaria | None) -> bool:
    # Mesma regra da API (integracao.validar_conta), para planilha e API não divergirem.
    if conta is None:
        return False
    dados = json.loads(conta.dados_cifrados)
    if linha.chave_pix:
        return "chave" in dados and normalizar_chave_pix(
            linha.chave_pix
        ) == normalizar_chave_pix(dados["chave"])
    if "numero" not in dados:
        return False
    informada = {
        "banco": linha.banco or "",
        "agencia": linha.agencia or "",
        "numero": linha.conta or "",
    }
    return normalizar_conta(informada) == normalizar_conta(dados)


def validar_lote(
    sessao: Session, linhas: list[LinhaLoteEntrada]
) -> list[LinhaLoteSaida]:
    cnpjs = [re.sub(r"\D", "", linha.cnpj) for linha in linhas]
    identidades = {
        i.cnpj: i
        for i in sessao.scalars(select(Identidade).where(Identidade.cnpj.in_(cnpjs)))
    }
    contas = {
        c.id: c
        for c in sessao.scalars(
            select(ContaBancaria).where(
                ContaBancaria.id.in_(i.conta_vigente_id for i in identidades.values())
            )
        )
    }

    saida = []
    for linha, cnpj in zip(linhas, cnpjs, strict=True):
        identidade = identidades.get(cnpj)
        if not cnpj_valido(cnpj):
            situacao = "cnpj_invalido"
        elif identidade is None:
            situacao = "nao_cadastrado"
        elif identidade.status != StatusIdentidade.ativa:
            # Quem consulta não vê em_revisao/suspensa, só que não está verificada.
            situacao = "nao_verificada"
        else:
            situacao = "verificada"

        conta = None
        if linha.chave_pix or linha.banco or linha.agencia or linha.conta:
            vigente = (
                contas.get(identidade.conta_vigente_id)
                if identidade is not None and situacao == "verificada"
                else None
            )
            conta = "confere" if conta_confere(linha, vigente) else "diverge"
        saida.append(
            LinhaLoteSaida(
                cnpj=cnpj or linha.cnpj,
                situacao=situacao,
                razao_social=identidade.razao_social if identidade else None,
                conta=conta,
            )
        )
    return saida
