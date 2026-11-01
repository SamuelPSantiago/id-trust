from fastapi.testclient import TestClient

from tests.conftest import PagadoresCenario

NOVO = {
    "cnpj": "11444777000161",
    "nome": "DISTRIBUIDORA GAMA LTDA",
    "email": "Joao@Gama.exemplo.com.br",
    "senha": "senha-forte-1",
}


def test_cadastro_abre_sessao_e_permite_entrar_de_novo(cliente: TestClient) -> None:
    resposta = cliente.post("/api/autenticacao/pagador/cadastro", json=NOVO)
    assert resposta.status_code == 201, resposta.text
    assert resposta.json()["email"] == "joao@gama.exemplo.com.br"
    assert (
        cliente.get("/api/autenticacao/pagador/sessao").json()["nome"] == NOVO["nome"]
    )

    cliente.post("/api/autenticacao/sessao/encerrar")
    assert cliente.get("/api/autenticacao/pagador/sessao").status_code == 401

    login = cliente.post(
        "/api/autenticacao/pagador/login",
        json={"email": "joao@gama.exemplo.com.br", "senha": NOVO["senha"]},
    ).json()
    assert login["autenticado"] is True
    assert login["sessao"]["cnpj"] == NOVO["cnpj"]


def test_cadastro_recusa_cnpj_ou_email_ja_usados(
    cliente: TestClient, pagadores: PagadoresCenario
) -> None:
    mesmo_cnpj = cliente.post(
        "/api/autenticacao/pagador/cadastro", json={**NOVO, "cnpj": pagadores.a.cnpj}
    )
    assert mesmo_cnpj.json()["erro"]["codigo"] == "pagador_ja_cadastrado"
    mesmo_email = cliente.post(
        "/api/autenticacao/pagador/cadastro", json={**NOVO, "email": pagadores.a.email}
    )
    assert mesmo_email.json()["erro"]["codigo"] == "email_ja_cadastrado"
    curta = cliente.post(
        "/api/autenticacao/pagador/cadastro", json={**NOVO, "senha": "1"}
    )
    assert curta.status_code == 422


def test_login_do_seed_e_bloqueio_apos_cinco_falhas(
    cliente: TestClient, pagadores: PagadoresCenario
) -> None:
    def entrar(senha: str) -> dict:
        return cliente.post(
            "/api/autenticacao/pagador/login",
            json={"email": pagadores.a.email, "senha": senha},
        ).json()

    assert entrar(pagadores.a.senha)["autenticado"] is True
    for _ in range(4):
        assert entrar("errada")["motivo"] == "credenciais_invalidas"
    bloqueio = entrar("errada")
    assert bloqueio["motivo"] == "bloqueado" and bloqueio["bloqueado_ate"]
    # Bloqueado, nem a senha certa entra.
    assert entrar(pagadores.a.senha)["motivo"] == "bloqueado"


def test_sessao_do_pagador_nao_serve_ao_representante(
    cliente: TestClient, pagadores: PagadoresCenario
) -> None:
    cliente.post(
        "/api/autenticacao/pagador/login",
        json={"email": pagadores.b.email, "senha": pagadores.b.senha},
    )
    assert cliente.get("/api/autenticacao/sessao").status_code == 403
    desconhecido = cliente.post(
        "/api/autenticacao/pagador/login",
        json={"email": "ninguem@exemplo.com.br", "senha": "x"},
    ).json()
    assert desconhecido["motivo"] == "credenciais_invalidas"
