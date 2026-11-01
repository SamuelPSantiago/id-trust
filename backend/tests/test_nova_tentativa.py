from sqlalchemy import select
from sqlalchemy.orm import Session

from app import seed
from app.modulos.conta.esquemas import ChavePixEntrada
from app.modulos.conta.modelos import ContaBancaria
from app.modulos.identidade import servico
from app.modulos.identidade.modelos import Identidade, StatusIdentidade
from app.provedores.simulados.provedores import criar_provedores_simulados
from tests.cenarios import CENARIO_FORA_DO_QSA


def test_qsa_reprovado_pode_ser_consultado_de_novo(cliente, cadastrar_e_confirmar):
    identidade_id = cadastrar_e_confirmar(CENARIO_FORA_DO_QSA)["identidade"]["id"]

    resposta = cliente.post(f"/api/identidades/{identidade_id}/empresa")

    assert resposta.status_code == 200, resposta.text
    # O QSA simulado não muda: a nova consulta reprova de novo.
    assert resposta.json()["status"] == "em_revisao"


def test_conta_reprovada_pode_ser_trocada_e_ativa_a_identidade(sessao: Session):
    seed.main(com_cenarios=True)
    identidade = sessao.scalar(
        select(Identidade).where(Identidade.cnpj == "44555666000181")
    )
    assert identidade.status == StatusIdentidade.em_revisao

    servico.verificar_conta_inicial(
        sessao,
        identidade.id,
        identidade.id,
        ChavePixEntrada(tipo="chave_pix", chave="44555666000181"),
        criar_provedores_simulados().titularidade,
    )

    assert identidade.status == StatusIdentidade.ativa
    assert sessao.get(ContaBancaria, identidade.conta_vigente_id).versao == 2
