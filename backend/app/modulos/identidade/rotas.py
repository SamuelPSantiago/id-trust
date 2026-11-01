from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response

from app.core.banco import SessaoBanco
from app.core.erros import NaoEncontrado
from app.core.seguranca import (
    CHAVE_CADASTRO,
    marcar_cadastro_em_andamento,
    obter_cadastro_em_andamento,
)
from app.modulos.canal.servico import ResultadoCodigo
from app.modulos.identidade import servico
from app.modulos.identidade.esquemas import (
    CadastroIdentidadeSaida,
    CodigoEntrada,
    ConfirmacaoCanalSaida,
    IdentidadeEntrada,
)
from app.provedores.interfaces import ConsultaCnpj
from app.provedores.selecao import obter_consulta_cnpj

router = APIRouter(prefix="/identidades", tags=["identidade"])

CadastroDesteNavegador = Annotated[UUID, Depends(obter_cadastro_em_andamento)]


def obter_cadastro_marcado(request: Request) -> UUID:
    if CHAVE_CADASTRO not in request.session:
        raise NaoEncontrado("Nenhum cadastro em andamento neste navegador.")
    return obter_cadastro_em_andamento(request)


@router.post("", response_model=CadastroIdentidadeSaida, status_code=201)
def iniciar_identidade(
    dados: IdentidadeEntrada,
    request: Request,
    sessao: SessaoBanco,
    consulta_cnpj: Annotated[ConsultaCnpj, Depends(obter_consulta_cnpj)],
) -> CadastroIdentidadeSaida:
    identidade = servico.iniciar_identidade(sessao, dados, consulta_cnpj)
    marcar_cadastro_em_andamento(request, identidade.id)
    return CadastroIdentidadeSaida.de_identidade(identidade)


@router.get("/cadastro", response_model=CadastroIdentidadeSaida)
def obter_cadastro(
    sessao: SessaoBanco,
    cadastro_id: Annotated[UUID, Depends(obter_cadastro_marcado)],
) -> CadastroIdentidadeSaida:
    identidade = servico.obter_cadastro(sessao, cadastro_id)
    return CadastroIdentidadeSaida.de_identidade(identidade)


@router.post("/{identidade_id}/canal/confirmacao", response_model=ConfirmacaoCanalSaida)
def confirmar_canal(
    identidade_id: UUID,
    dados: CodigoEntrada,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
) -> ConfirmacaoCanalSaida:
    identidade, validacao = servico.confirmar_canal(
        sessao, identidade_id, cadastro_id, dados.codigo
    )
    confirmado = validacao.resultado == ResultadoCodigo.confirmado
    return ConfirmacaoCanalSaida(
        confirmado=confirmado,
        motivo=None if confirmado else validacao.resultado.value,
        tentativas_restantes=validacao.tentativas_restantes,
        identidade=CadastroIdentidadeSaida.de_identidade(identidade),
    )


@router.post("/{identidade_id}/canal/codigo", status_code=204)
def reenviar_codigo(
    identidade_id: UUID, sessao: SessaoBanco, cadastro_id: CadastroDesteNavegador
) -> Response:
    servico.reenviar_codigo(sessao, identidade_id, cadastro_id)
    return Response(status_code=204)
