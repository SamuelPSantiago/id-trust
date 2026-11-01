import hashlib
import hmac
import json
import socket
from datetime import date
from decimal import Decimal

import httpx
import pytest

from app.core.banco import SessaoLocal
from app.core.config import obter_configuracao
from app.modulos.conta.modelos import ContaBancaria, TipoConta
from app.modulos.identidade.modelos import Identidade, StatusIdentidade, TipoCanal
from app.modulos.integracao.boleto import (
    BoletoInvalido,
    ler_boleto,
    modulo10,
    modulo11,
)
from tests.cenarios import CENARIO_APROVADO
from tests.webauthn_teste import AutenticadorTeste

HOJE = date(2026, 11, 1)
CNPJ_FORNECEDOR = "11444777000161"
CNPJ_OUTRO = "11222333000181"
CAMPO_LIVRE = "1234567890123456789012345"


def montar_codigo_barras(banco: str, fator: int, centavos: int) -> str:
    sem_dv = f"{banco}9{fator:04d}{centavos:010d}{CAMPO_LIVRE}"
    return sem_dv[:4] + str(modulo11(sem_dv)) + sem_dv[4:]


def montar_linha_digitavel(codigo: str) -> str:
    campos = [codigo[0:4] + codigo[19:24], codigo[24:34], codigo[34:44]]
    return "".join(c + str(modulo10(c)) for c in campos) + codigo[4] + codigo[5:19]


# 2026-11-10 no ciclo do fator que recomeçou em 1000 em 22/02/2025.
FATOR_10_NOV_2026 = 1000 + (date(2026, 11, 10) - date(2025, 2, 22)).days


# --- Leitura do boleto ---


def test_boleto_le_linha_digitavel_e_codigo_de_barras():
    codigo = montar_codigo_barras("341", FATOR_10_NOV_2026, 150075)
    linha = montar_linha_digitavel(codigo)
    mascarada = f"{linha[:5]}.{linha[5:10]} {linha[10:15]}.{linha[15:21]} {linha[21:]}"

    for entrada in (codigo, linha, mascarada):
        boleto = ler_boleto(entrada, HOJE)
        assert boleto.codigo_barras == codigo
        assert boleto.banco == "341"
        assert boleto.valor == Decimal("1500.75")
        assert boleto.vencimento == date(2026, 11, 10)


def test_boleto_fator_do_ciclo_antigo_e_sem_valor():
    # Fator 1000 é 03/07/2000 no ciclo original; em 2001 esse é o mais próximo.
    boleto = ler_boleto(montar_codigo_barras("001", 1000, 0), date(2001, 1, 1))
    assert boleto.vencimento == date(2000, 7, 3)
    assert boleto.valor is None
    assert ler_boleto(montar_codigo_barras("001", 0, 100), HOJE).vencimento is None


@pytest.mark.parametrize(
    ("posicao", "mensagem"),
    [
        (3, "dígito errado"),
        (25, "dígito errado"),
        (32, "verificador geral"),
        (40, "verificador geral"),
    ],
)
def test_boleto_com_digito_trocado_e_recusado(posicao, mensagem):
    linha = montar_linha_digitavel(montar_codigo_barras("341", 2000, 100))
    trocado = str((int(linha[posicao]) + 1) % 10)
    with pytest.raises(BoletoInvalido, match=mensagem):
        ler_boleto(linha[:posicao] + trocado + linha[posicao + 1 :], HOJE)


def test_boleto_de_arrecadacao_e_tamanho_errado_sao_recusados():
    with pytest.raises(BoletoInvalido, match="arrecadação"):
        ler_boleto("8" * 48, HOJE)
    with pytest.raises(BoletoInvalido, match="47 dígitos"):
        ler_boleto("123", HOJE)


# --- Fluxo pela API ---


@pytest.fixture
def autenticador():
    config = obter_configuracao()
    return AutenticadorTeste(config.webauthn_rp_id, config.webauthn_origin)


@pytest.fixture
def consultante_ativo(cliente, cadastrar_e_confirmar, autenticador):
    """Empresa que paga: identidade ativa e representante logado com passkey."""
    identidade_id = cadastrar_e_confirmar(CENARIO_APROVADO)["identidade"]["id"]
    opcoes = cliente.post("/api/autenticacao/passkey/registro/opcoes").json()
    registro = cliente.post(
        "/api/autenticacao/passkey/registro",
        json={"credencial": autenticador.registrar(opcoes)},
    )
    assert registro.status_code == 200, registro.text
    assert cliente.post(f"/api/identidades/{identidade_id}/prova-de-vida").is_success
    ativa = cliente.post(
        f"/api/identidades/{identidade_id}/conta-inicial",
        json={"tipo": "chave_pix", "chave": CENARIO_APROVADO.cnpj},
    )
    assert ativa.json()["status"] == "ativa", ativa.text
    return identidade_id


@pytest.fixture
def fornecedor_ativo():
    """Fornecedor com conta verificada no Itaú (341)."""
    with SessaoLocal() as sessao, sessao.begin():
        fornecedor = Identidade(
            cnpj=CNPJ_FORNECEDOR,
            razao_social="FORNECEDORA EXEMPLO LTDA",
            status=StatusIdentidade.ativa,
            canal_tipo=TipoCanal.email,
            canal_original="fin@fornecedora.exemplo.com.br",
        )
        sessao.add(fornecedor)
        sessao.flush()
        conta = ContaBancaria(
            identidade_id=fornecedor.id,
            versao=1,
            tipo=TipoConta.conta,
            dados_cifrados=json.dumps(
                {"banco": "341", "agencia": "0123", "numero": "45678-9"}
            ),
            titular_documento=CNPJ_FORNECEDOR,
        )
        sessao.add(conta)
        sessao.flush()
        fornecedor.conta_vigente_id = conta.id


def elevar(cliente, autenticador):
    opcoes = cliente.post(
        "/api/autenticacao/elevacao/passkey/opcoes",
        json={"acao": "gerenciar_integracoes"},
    ).json()
    resposta = cliente.post(
        "/api/autenticacao/elevacao/passkey",
        json={"credencial": autenticador.autenticar(opcoes)},
    )
    assert resposta.status_code == 201, resposta.text


def gerar_chave(cliente, autenticador) -> dict[str, str]:
    elevar(cliente, autenticador)
    resposta = cliente.post("/api/integracoes/chave-api")
    assert resposta.status_code == 201, resposta.text
    return {"Authorization": f"Bearer {resposta.json()['chave']}"}


def validar_boleto(cliente, cabecalho, **dados):
    resposta = cliente.post("/api/v1/validacoes/boleto", json=dados, headers=cabecalho)
    assert resposta.status_code == 200, resposta.text
    return resposta.json()


def test_chave_api_exige_reautenticacao_e_identidade_ativa(
    cliente, consultante_ativo, autenticador
):
    sem_elevacao = cliente.post("/api/integracoes/chave-api")
    assert sem_elevacao.status_code == 403
    assert sem_elevacao.json()["erro"]["codigo"] == "reautenticacao_necessaria"

    cabecalho = gerar_chave(cliente, autenticador)
    painel = cliente.get("/api/integracoes").json()
    assert (
        cabecalho["Authorization"]
        .removeprefix("Bearer ")
        .startswith(painel["chave_api"]["prefixo"])
    )

    # A chave em claro não fica no banco nem volta no painel.
    assert "chave" not in painel["chave_api"]


def test_api_valida_boleto_do_fornecedor(
    cliente, consultante_ativo, fornecedor_ativo, autenticador
):
    assert cliente.get("/api/v1/fornecedores/x").status_code == 401
    cabecalho = gerar_chave(cliente, autenticador)

    fornecedor = cliente.get(
        f"/api/v1/fornecedores/{CNPJ_FORNECEDOR}", headers=cabecalho
    ).json()
    assert fornecedor["verificado"] is True
    assert "conta" not in json.dumps(fornecedor)

    linha_itau = montar_linha_digitavel(montar_codigo_barras("341", 2600, 99990))
    confere = validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor=CNPJ_FORNECEDOR,
        linha_digitavel=linha_itau,
        cnpj_beneficiario=CNPJ_FORNECEDOR,
    )
    assert confere["resultado"] == "confere"
    assert confere["conferencias"] == {"beneficiario": "confere", "banco": "confere"}
    assert confere["boleto"]["valor"] == "999.90"

    adulterado = validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor=CNPJ_FORNECEDOR,
        linha_digitavel=linha_itau,
        cnpj_beneficiario=CNPJ_OUTRO,
    )
    assert adulterado["resultado"] == "diverge"

    outro_banco = validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor=CNPJ_FORNECEDOR,
        linha_digitavel=montar_linha_digitavel(montar_codigo_barras("237", 2600, 1)),
    )
    assert outro_banco["resultado"] == "atencao"
    assert outro_banco["conferencias"]["beneficiario"] == "nao_informado"

    invalido = validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor=CNPJ_FORNECEDOR,
        linha_digitavel="1" * 47,
    )
    assert invalido["resultado"] == "invalido"
    assert invalido["boleto"] is None

    desconhecido = validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor="45997418000153",
        linha_digitavel=linha_itau,
    )
    assert desconhecido["resultado"] == "nao_verificado"
    assert desconhecido["fornecedor"] is None


def test_api_valida_conta_sem_expor_a_verificada(
    cliente, consultante_ativo, fornecedor_ativo, autenticador
):
    cabecalho = gerar_chave(cliente, autenticador)

    def validar(conta):
        resposta = cliente.post(
            "/api/v1/validacoes/conta",
            json={"cnpj_fornecedor": CNPJ_FORNECEDOR, "conta": conta},
            headers=cabecalho,
        )
        assert resposta.status_code == 200, resposta.text
        assert "45678" not in resposta.text
        return resposta.json()["resultado"]

    conta = {"tipo": "conta", "banco": "341", "agencia": "123", "numero": "456789"}
    assert validar(conta) == "confere"
    assert validar({**conta, "numero": "456780"}) == "diverge"
    assert validar({"tipo": "chave_pix", "chave": "fin@x.com"}) == "nao_comparavel"


def test_chave_revogada_para_de_funcionar(cliente, consultante_ativo, autenticador):
    cabecalho = gerar_chave(cliente, autenticador)
    assert cliente.post("/api/integracoes/chave-api/revogar").status_code == 204
    resposta = cliente.get(f"/api/v1/fornecedores/{CNPJ_OUTRO}", headers=cabecalho)
    assert resposta.status_code == 401
    assert cliente.get("/api/integracoes").json()["chave_api"] is None


@pytest.fixture
def rede_falsa(monkeypatch):
    """Resolve hosts sem DNS real e captura os POSTs dos webhooks."""
    enderecos = {
        "erp.exemplo.com.br": "93.184.216.34",
        "interno.exemplo.com.br": "10.0.0.5",
    }
    enviados = []

    resolver_real = socket.getaddrinfo

    def resolver(host, porta, *args, **kwargs):
        if host not in enderecos:
            return resolver_real(host, porta, *args, **kwargs)
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", (enderecos[host], porta))]

    def postar(url, *, content, headers, **kwargs):
        enviados.append({"url": url, "corpo": content, "headers": headers})
        return httpx.Response(200)

    monkeypatch.setattr(socket, "getaddrinfo", resolver)
    monkeypatch.setattr(httpx, "post", postar)
    return enviados


def test_webhook_do_erp_recebe_validacao_assinada(
    cliente, consultante_ativo, fornecedor_ativo, autenticador, rede_falsa
):
    cabecalho = gerar_chave(cliente, autenticador)

    for url in ("http://erp.exemplo.com.br/x", "https://interno.exemplo.com.br/x"):
        elevar(cliente, autenticador)
        recusada = cliente.post("/api/integracoes/webhooks/erp", json={"url": url})
        assert recusada.status_code == 422, url
        assert recusada.json()["erro"]["codigo"] == "url_webhook_invalida"

    elevar(cliente, autenticador)
    salvo = cliente.post(
        "/api/integracoes/webhooks/erp",
        json={"url": "https://erp.exemplo.com.br/idtrust"},
    )
    assert salvo.status_code == 200, salvo.text
    segredo = salvo.json()["segredo"]

    validar_boleto(
        cliente,
        cabecalho,
        cnpj_fornecedor=CNPJ_FORNECEDOR,
        linha_digitavel=montar_linha_digitavel(montar_codigo_barras("341", 2600, 1)),
    )

    [envio] = rede_falsa
    esperado = hmac.new(segredo.encode(), envio["corpo"], hashlib.sha256).hexdigest()
    assert envio["headers"]["X-IdTrust-Assinatura"] == f"sha256={esperado}"
    corpo = json.loads(envio["corpo"])
    assert corpo["evento"] == "validacao.boleto"
    assert corpo["dados"]["resultado"] == "confere"
    [webhook] = cliente.get("/api/integracoes").json()["webhooks"]
    assert webhook["ultimo_status"] == 200

    teste = cliente.post("/api/integracoes/webhooks/erp/teste").json()
    assert teste == {"entregue": True, "status_http": 200}

    assert cliente.post("/api/integracoes/webhooks/erp/remover").status_code == 204
    assert cliente.get("/api/integracoes").json()["webhooks"] == []
