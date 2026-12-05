"""Canais oficiais cadastrados pelas empresas: quem cadastra é verificado, cada
mudança pede reautenticação e o verificador responde com a empresa dona."""

import pyotp
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, update

from app import seed
from app.core.banco import SessaoLocal
from app.modulos.autenticacao.modelos import Representante
from app.modulos.identidade.modelos import Identidade
from app.modulos.oficial import rede
from app.modulos.oficial.canais import RE_CODIGO
from app.modulos.oficial.modelos import CanalOficial, TipoCanal
from app.modulos.oficial.registro import id_onchain
from tests.cenarios import CENARIO_APROVADO, CENARIO_FORA_DO_QSA
from tests.test_laboratorio import entrar_com_totp

TX = "0x" + "cd" * 32
EMPRESA = {"nome": "METALURGICA HORIZONTE LTDA", "cnpj": CENARIO_APROVADO.cnpj}


@pytest.fixture(autouse=True)
def enviados(cliente: TestClient, monkeypatch: pytest.MonkeyPatch) -> list[bytes]:
    seed.main(com_cenarios=True)
    entrar_com_totp(cliente, CENARIO_APROVADO.cnpj)
    monkeypatch.setattr(rede, "consultar_registro", lambda _id: None)
    # Sem internet nos testes: guarda o que iria para a Sepolia.
    lista: list[bytes] = []
    monkeypatch.setattr(rede, "enviar", lambda dados: lista.append(dados) or TX)
    return lista


def elevar(cliente: TestClient) -> None:
    # O login já gastou o código desta janela; o teste libera o reuso.
    with SessaoLocal() as sessao, sessao.begin():
        sessao.execute(update(Representante).values(totp_ultimo_passo=None))
    resposta = cliente.post(
        "/api/autenticacao/elevacao/totp",
        json={
            "acao": "gerenciar_canais",
            "codigo": pyotp.TOTP(seed.SEGREDO_TOTP_DEMO).now(),
        },
    )
    assert resposta.json()["elevado"] is True, resposta.text


def adicionar(cliente: TestClient, **corpo: str) -> dict:
    elevar(cliente)
    resposta = cliente.post("/api/oficial/canais", json=corpo)
    assert resposta.status_code == 201, resposta.text
    return resposta.json()


def verificar(cliente: TestClient, tipo: str, valor: str, **extra: str) -> dict:
    resposta = cliente.post(
        "/api/oficial/verificar", json={"tipo": tipo, "valor": valor, **extra}
    )
    assert resposta.status_code == 200, resposta.text
    return resposta.json()


def registrar(tipo_contrato: int, tipo: str, valor: str) -> bytes:
    palavra = lambda n: n.to_bytes(32, "big")  # noqa: E731
    return (
        rede.SELETOR_REGISTRAR
        + palavra(64)
        + palavra(tipo_contrato)
        + palavra(1)
        + id_onchain(tipo, valor)
    )


def test_cadastrar_canal_exige_reautenticacao(cliente: TestClient) -> None:
    sem_elevar = cliente.post(
        "/api/oficial/canais", json={"tipo": "site", "valor": "horizonte.com.br"}
    )

    assert sem_elevar.status_code == 403
    assert sem_elevar.json()["erro"]["codigo"] == "reautenticacao_necessaria"
    assert cliente.get("/api/oficial/canais").json() == []


def test_empresa_nao_verificada_nao_cadastra(cliente: TestClient) -> None:
    cliente.post("/api/autenticacao/sessao/encerrar")
    entrar_com_totp(cliente, CENARIO_FORA_DO_QSA.cnpj)

    resposta = cliente.post(
        "/api/oficial/canais", json={"tipo": "site", "valor": "horizonte.com.br"}
    )

    assert resposta.status_code == 409


def test_site_cadastrado_vira_oficial_com_a_empresa(
    cliente: TestClient, enviados: list[bytes]
) -> None:
    canal = adicionar(
        cliente, tipo="site", valor="https://www.horizonte.com.br/contato"
    )

    assert canal["valor"] == "horizonte.com.br"
    assert canal["transacao"].endswith(TX)
    assert enviados == [registrar(0, "dominio", "horizonte.com.br")]
    resultado = verificar(cliente, "link", "https://loja.horizonte.com.br/pedido")
    assert resultado["oficial"] is True
    assert resultado["empresa"] == EMPRESA
    # Cada reautenticação vale para uma mudança só.
    repetido = cliente.post(
        "/api/oficial/canais", json={"tipo": "site", "valor": "outro.com.br"}
    )
    assert repetido.status_code == 403


def test_perfil_carteira_e_comunicado(cliente: TestClient) -> None:
    perfil = adicionar(
        cliente, tipo="perfil", plataforma="instagram", valor="@Metal.Horizonte"
    )
    carteira = adicionar(cliente, tipo="carteira", valor="0x" + "AB" * 20)
    comunicado = adicionar(cliente, tipo="comunicado", titulo="Nova conta bancária")

    assert perfil["valor"] == "metal.horizonte"
    assert carteira["valor"] == "0x" + "ab" * 20
    assert RE_CODIGO.match(comunicado["valor"])
    pelo_link = verificar(cliente, "perfil", "https://instagram.com/metal.horizonte/")
    assert pelo_link["oficial"] is True
    assert pelo_link["empresa"] == EMPRESA
    assert verificar(cliente, "carteira", "0x" + "Ab" * 20)["oficial"] is True
    aviso = verificar(cliente, "comunicado", comunicado["valor"].lower())
    assert aviso["oficial"] is True
    assert "Nova conta bancária" in aviso["titulo"]


def test_perfil_imitador_e_apontado(cliente: TestClient) -> None:
    adicionar(cliente, tipo="perfil", plataforma="instagram", valor="@horizonte")

    imitador = verificar(
        cliente, "perfil", "@horizonte_suporte", plataforma="instagram"
    )
    trocado = verificar(cliente, "perfil", "@horizomte", plataforma="instagram")

    assert imitador["oficial"] is False
    assert any("@horizonte" in a for a in imitador["alertas"])
    assert trocado["oficial"] is False
    assert any("letras trocadas" in a for a in trocado["alertas"])


@pytest.mark.parametrize(
    ("tipo", "valor", "status"),
    [
        ("site", "idtrust.com.br", 409),
        ("site", "app.idtrust.com.br", 409),
        ("site", "bit.ly", 422),
        ("site", "192.168.0.1", 422),
        ("carteira", "0x123", 422),
    ],
)
def test_canal_da_id_trust_ou_invalido_e_recusado(
    cliente: TestClient, tipo: str, valor: str, status: int
) -> None:
    elevar(cliente)

    resposta = cliente.post("/api/oficial/canais", json={"tipo": tipo, "valor": valor})

    assert resposta.status_code == status


def test_editar_troca_o_canal_e_revoga_o_antigo(
    cliente: TestClient, enviados: list[bytes]
) -> None:
    canal = adicionar(cliente, tipo="perfil", plataforma="x", valor="@horizonte")
    elevar(cliente)

    resposta = cliente.post(
        f"/api/oficial/canais/{canal['id']}",
        json={"plataforma": "x", "valor": "@horizonte_oficial"},
    )

    assert resposta.status_code == 200, resposta.text
    assert enviados[1] == rede.SELETOR_REVOGAR + id_onchain("perfil", "x:horizonte")
    assert (
        verificar(cliente, "perfil", "@horizonte", plataforma="x")["oficial"] is False
    )
    novo = verificar(cliente, "perfil", "@horizonte_oficial", plataforma="x")
    assert novo["oficial"] is True


def test_remover_tira_do_registro(cliente: TestClient, enviados: list[bytes]) -> None:
    canal = adicionar(cliente, tipo="carteira", valor="0x" + "12" * 20)
    elevar(cliente)

    resposta = cliente.post(f"/api/oficial/canais/{canal['id']}/remover")

    assert resposta.status_code == 204
    assert enviados[-1] == rede.SELETOR_REVOGAR + id_onchain(
        "carteira", "0x" + "12" * 20
    )
    assert cliente.get("/api/oficial/canais").json() == []
    assert verificar(cliente, "carteira", "0x" + "12" * 20)["oficial"] is False


def test_canal_de_outra_empresa_nao_e_alcancavel(cliente: TestClient) -> None:
    with SessaoLocal() as sessao, sessao.begin():
        outra = sessao.scalar(
            select(Identidade.id).where(Identidade.cnpj == CENARIO_FORA_DO_QSA.cnpj)
        )
        canal = CanalOficial(
            identidade_id=outra, tipo=TipoCanal.site, plataforma="", valor="vale.com.br"
        )
        sessao.add(canal)
        sessao.flush()
        canal_id = canal.id

    elevar(cliente)
    editar = cliente.post(f"/api/oficial/canais/{canal_id}", json={"valor": "a.com.br"})
    elevar(cliente)
    remover = cliente.post(f"/api/oficial/canais/{canal_id}/remover")

    assert editar.status_code == 404
    assert remover.status_code == 404
    # Empresa sem identidade ativa não tem canal oficial.
    assert verificar(cliente, "link", "https://vale.com.br")["oficial"] is False
