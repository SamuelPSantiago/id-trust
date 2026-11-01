import json
from uuid import UUID

from sqlalchemy import select

from app.modulos.conta.modelos import ContaBancaria
from app.modulos.identidade.modelos import Identidade
from app.modulos.trilha.modelos import EventoTrilha
from tests.cenarios import CENARIO_APROVADO, CENARIO_FORA_DO_QSA


def test_criterio_1_identidade_com_todas_as_camadas_fica_ativa(
    cliente, sessao, cadastrar_e_confirmar
):
    # Dado
    confirmacao = cadastrar_e_confirmar(CENARIO_APROVADO)
    identidade_id = confirmacao["identidade"]["id"]
    assert confirmacao["confirmado"] is True
    assert confirmacao["identidade"]["status"] == "em_verificacao"

    prova = cliente.post(f"/api/identidades/{identidade_id}/prova-de-vida")
    assert prova.status_code == 200, prova.text
    assert prova.json()["status"] == "em_verificacao"

    # Quando
    resposta = cliente.post(
        f"/api/identidades/{identidade_id}/conta-inicial",
        json={"tipo": "chave_pix", "chave": "11222333000181"},
    )

    # Então
    assert resposta.status_code == 200, resposta.text
    corpo = resposta.json()
    assert corpo["status"] == "ativa"
    assert corpo["ativada_em"] is not None
    assert [c["camada"] for c in corpo["camadas"]] == [
        "empresa",
        "cpf_no_qsa",
        "prova_de_vida",
        "titularidade",
    ]
    assert all(c["resultado"] == "aprovada" for c in corpo["camadas"])

    identidade = sessao.get(Identidade, UUID(identidade_id))
    conta = sessao.get(ContaBancaria, identidade.conta_vigente_id)
    assert conta.versao == 1

    eventos = sessao.scalars(
        select(EventoTrilha).where(EventoTrilha.identidade_id == identidade.id)
    ).all()
    verificacoes = [e for e in eventos if e.tipo == "verificacao"]
    assert len(verificacoes) == 4
    assert all(
        e.resultado == "aprovada" and e.fonte and e.ocorrido_em for e in verificacoes
    )
    assert [e.resultado for e in eventos if e.tipo == "status_alterado"] == ["ativa"]
    dados_da_trilha = json.dumps([e.dados for e in eventos])
    for sensivel in ("12345678909", "456789", "Ana"):
        assert sensivel not in dados_da_trilha


def test_criterio_2_cpf_fora_do_qsa_fica_em_revisao(cliente, cadastrar_e_confirmar):
    # Dado / Quando
    confirmacao = cadastrar_e_confirmar(CENARIO_FORA_DO_QSA)

    # Então
    identidade_id = confirmacao["identidade"]["id"]
    assert confirmacao["confirmado"] is True
    assert confirmacao["identidade"]["status"] == "em_revisao"

    verificacoes = cliente.get(f"/api/identidades/{identidade_id}/verificacoes")
    assert verificacoes.status_code == 200
    camadas = {c["camada"]: c["resultado"] for c in verificacoes.json()["camadas"]}
    assert camadas["empresa"] == "aprovada"
    assert camadas["cpf_no_qsa"] == "reprovada"
    assert verificacoes.json()["ativada_em"] is None

    prova = cliente.post(f"/api/identidades/{identidade_id}/prova-de-vida")
    assert prova.status_code == 409
    assert prova.json()["erro"]["codigo"] == "identidade_em_revisao"
