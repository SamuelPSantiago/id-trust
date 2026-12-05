"""Verificador de canais oficiais, registro assinado e decodificador (desafio 10)."""

import pytest
from eth_account import Account
from eth_account.messages import encode_defunct
from fastapi.testclient import TestClient

from app import seed
from app.modulos.oficial import demonstracao, rede
from app.modulos.oficial.registro import assinante_de, id_onchain, serializar
from tests.cenarios import CENARIO_APROVADO, CENARIO_FORA_DO_QSA
from tests.test_laboratorio import entrar_com_totp


@pytest.fixture(autouse=True)
def consultante_verificado(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Quem checa é checado: os testes usam uma empresa com identidade ativa.
    seed.main(com_cenarios=True)
    entrar_com_totp(cliente, CENARIO_APROVADO.cnpj)
    # Sem internet nos testes; quem precisa da blockchain simula a resposta.
    monkeypatch.setattr(rede, "consultar_registro", lambda _id: None)


def test_sem_login_nao_verifica(cliente: TestClient) -> None:
    cliente.post("/api/autenticacao/sessao/encerrar")

    resposta = cliente.post(
        "/api/oficial/verificar", json={"tipo": "comunicado", "valor": "IDT-0000-0000"}
    )

    assert resposta.status_code == 401


def test_empresa_nao_verificada_nao_verifica(cliente: TestClient) -> None:
    cliente.post("/api/autenticacao/sessao/encerrar")
    entrar_com_totp(cliente, CENARIO_FORA_DO_QSA.cnpj)

    verificacao = cliente.post("/api/oficial/verificar", json={"valor": "x.com"})
    decodificacao = cliente.post(
        "/api/oficial/decodificar", json={"para": demonstracao.TOKEN, "dados": "0x"}
    )

    assert verificacao.status_code == 409
    assert decodificacao.status_code == 409


def test_registro_assinado_continua_publico(cliente: TestClient) -> None:
    cliente.post("/api/autenticacao/sessao/encerrar")

    assert cliente.get("/api/oficial/registro").status_code == 200


def verificar(cliente: TestClient, tipo: str, valor: str) -> dict:
    resposta = cliente.post(
        "/api/oficial/verificar", json={"tipo": tipo, "valor": valor}
    )
    assert resposta.status_code == 200, resposta.text
    return resposta.json()


def test_casos_de_demonstracao_sem_falso_positivo_nem_negativo(
    cliente: TestClient,
) -> None:
    avaliacao = cliente.get("/api/oficial/avaliacao").json()

    errados = [c["rotulo"] for c in avaliacao["casos"] if not c["acertou"]]
    assert errados == []
    assert avaliacao["falsos_positivos"] == 0
    assert avaliacao["falsos_negativos"] == 0
    assert avaliacao["legitimos"] >= 5 and avaliacao["maliciosos"] >= 5


def test_registro_e_assinado_pela_carteira_oficial_e_adulteracao_aparece(
    cliente: TestClient,
) -> None:
    registro = cliente.get("/api/oficial/registro").json()
    mensagem = encode_defunct(text=serializar(registro["conteudo"]))

    assert (
        Account.recover_message(mensagem, signature=registro["assinatura"])
        == registro["assinante"]
    )
    adulterado = registro["conteudo"] | {"dominios": {"idtrust-suporte.com": {}}}
    assert assinante_de(adulterado, registro["assinatura"]) != registro["assinante"]
    assert assinante_de(registro["conteudo"], "0x1234") is None


def test_canal_revogado_na_blockchain_deixa_de_ser_oficial(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(rede, "consultar_registro", lambda _id: "revogado")

    resultado = verificar(cliente, "link", "https://idtrust.kaibeapp.com/entrar")

    assert resultado["oficial"] is False
    assert resultado["onchain"]["confirmado"] is False


def test_confirmacao_onchain_aparece_quando_o_contrato_confirma(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    consultados = []
    monkeypatch.setattr(
        rede, "consultar_registro", lambda id_: consultados.append(id_) or "ativo"
    )

    resultado = verificar(cliente, "comunicado", "IDT-9B2N-4T7C")

    assert resultado["oficial"] is True
    assert resultado["empresa"]["nome"] == "ID Trust"
    assert resultado["onchain"]["confirmado"] is True
    assert consultados == [id_onchain("comunicado", "IDT-9B2N-4T7C")]


def test_sem_rede_responde_pelo_registro_assinado(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def falhar(_id: bytes) -> str:
        raise rede.RedeIndisponivel

    monkeypatch.setattr(rede, "consultar_registro", falhar)

    resultado = verificar(cliente, "link", "https://idtrust.kaibeapp.com")

    assert resultado["oficial"] is True
    assert any("blockchain" in alerta for alerta in resultado["alertas"])


def test_decodifica_aprovacao_ilimitada_como_perigo(cliente: TestClient) -> None:
    dados = demonstracao.chamada("095ea7b3", demonstracao.GOLPISTA, 2**256 - 1)

    resposta = cliente.post(
        "/api/oficial/decodificar", json={"para": demonstracao.TOKEN, "dados": dados}
    )

    corpo = resposta.json()
    assert corpo["risco"] == "perigo"
    assert corpo["funcao"] == "approve"
    assert "ILIMITADA" in corpo["resumo"]


def test_decodifica_transacao_buscada_pelo_hash(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        rede,
        "buscar_transacao",
        lambda _h: {
            "de": demonstracao.GOLPISTA,
            "para": demonstracao.TOKEN,
            "dados": demonstracao.chamada("a22cb465", demonstracao.GOLPISTA, 1),
        },
    )

    resposta = cliente.post("/api/oficial/decodificar", json={"hash": "0x" + "ab" * 32})

    assert resposta.json()["risco"] == "perigo"
    assert resposta.json()["link"].endswith("0x" + "ab" * 32)


def test_entrada_malformada_e_recusada(cliente: TestClient) -> None:
    sem_destino = cliente.post("/api/oficial/decodificar", json={"dados": "0x"})
    hex_invalido = cliente.post(
        "/api/oficial/decodificar", json={"para": demonstracao.TOKEN, "dados": "0xzz"}
    )
    grande_demais = cliente.post("/api/oficial/verificar", json={"valor": "a" * 501})

    assert sem_destino.status_code == 400
    assert hex_invalido.status_code == 422
    assert grande_demais.status_code == 422


def test_limite_de_requisicoes_segura_sobrecarga(cliente: TestClient) -> None:
    respostas = [
        cliente.post("/api/oficial/verificar", json={"valor": "x.com"})
        for _ in range(31)
    ]

    assert [r.status_code for r in respostas[:30]] == [200] * 30
    assert respostas[30].status_code == 429
    assert respostas[30].json()["erro"]["codigo"] == "muitas_requisicoes"


def test_transacao_ainda_na_fila_nao_parece_revogada(
    cliente: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(rede, "consultar_registro", lambda _id: "ausente")

    resultado = verificar(cliente, "link", "https://idtrust.kaibeapp.com")

    assert resultado["oficial"] is True
    assert resultado["onchain"] is None
