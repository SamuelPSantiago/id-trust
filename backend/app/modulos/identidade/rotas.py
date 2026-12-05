from datetime import date
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response

from app.core.banco import SessaoBanco
from app.core.erros import NaoEncontrado
from app.core.limite import limitar
from app.core.seguranca import (
    CHAVE_CADASTRO,
    PapelSessao,
    UsuarioSessao,
    exigir_papel,
    marcar_cadastro_em_andamento,
    obter_cadastro_em_andamento,
)
from app.modulos.autenticacao.servico import obter_representante_da_sessao
from app.modulos.canal.servico import ResultadoCodigo
from app.modulos.conta.esquemas import ContaEntrada
from app.modulos.identidade import servico
from app.modulos.identidade.esquemas import (
    CadastroIdentidadeSaida,
    CodigoEntrada,
    ConfirmacaoCanalSaida,
    IdentidadeEntrada,
    LinhaLoteSaida,
    LoteEntrada,
    VerificacoesSaida,
)
from app.modulos.integracao import servico as integracao
from app.modulos.integracao.esquemas import (
    BoletoEntrada,
    ContaFornecedorEntrada,
    ValidacaoBoletoSaida,
    ValidacaoContaSaida,
)
from app.provedores.interfaces import ConsultaCnpj, ProvaDeVida, TitularidadeConta
from app.provedores.selecao import (
    obter_consulta_cnpj,
    obter_prova_de_vida,
    obter_titularidade,
)

router = APIRouter(prefix="/identidades", tags=["identidade"])

CadastroDesteNavegador = Annotated[UUID, Depends(obter_cadastro_em_andamento)]


def obter_cadastro_marcado(request: Request) -> UUID:
    if CHAVE_CADASTRO not in request.session:
        raise NaoEncontrado("Nenhum cadastro em andamento neste navegador.")
    return obter_cadastro_em_andamento(request)


@router.post(
    "",
    response_model=CadastroIdentidadeSaida,
    status_code=201,
    dependencies=[Depends(limitar(10, 60))],
)
def iniciar_identidade(
    dados: IdentidadeEntrada,
    request: Request,
    sessao: SessaoBanco,
    consulta_cnpj: Annotated[ConsultaCnpj, Depends(obter_consulta_cnpj)],
) -> CadastroIdentidadeSaida:
    identidade = servico.iniciar_identidade(sessao, dados, consulta_cnpj)
    marcar_cadastro_em_andamento(request, identidade.id)
    return CadastroIdentidadeSaida.de_identidade(identidade, tem_fator=False)


# Tela Validar do painel: as mesmas regras da API de integração, sem histórico.
RepresentanteLogado = Annotated[
    UsuarioSessao, Depends(exigir_papel(PapelSessao.representante))
]


def exigir_identidade_ativa(
    sessao: SessaoBanco, usuario: RepresentanteLogado
) -> UsuarioSessao:
    # Sessão abre antes do QSA: sem isto, quem foi reprovado consultava contas alheias.
    representante = obter_representante_da_sessao(sessao, usuario.usuario_id)
    integracao.obter_identidade_ativa(sessao, representante.identidade_id)
    return usuario


ConsultanteAtivo = Annotated[UsuarioSessao, Depends(exigir_identidade_ativa)]


@router.post("/validacao-lote", response_model=list[LinhaLoteSaida])
def validar_lote(
    dados: LoteEntrada, sessao: SessaoBanco, _usuario: ConsultanteAtivo
) -> list[LinhaLoteSaida]:
    return servico.validar_lote(sessao, dados.linhas)


@router.post("/validacao-boleto", response_model=ValidacaoBoletoSaida)
def validar_boleto(
    dados: BoletoEntrada, sessao: SessaoBanco, _usuario: ConsultanteAtivo
) -> dict[str, Any]:
    return integracao.validar_boleto(
        sessao,
        None,
        dados.cnpj_fornecedor,
        dados.linha_digitavel,
        dados.cnpj_beneficiario,
        date.today(),
    )


@router.post("/validacao-conta", response_model=ValidacaoContaSaida)
def validar_conta(
    dados: ContaFornecedorEntrada, sessao: SessaoBanco, _usuario: ConsultanteAtivo
) -> dict[str, Any]:
    return integracao.validar_conta(sessao, None, dados.cnpj_fornecedor, dados.conta)


@router.get("/cadastro", response_model=CadastroIdentidadeSaida)
def obter_cadastro(
    sessao: SessaoBanco,
    cadastro_id: Annotated[UUID, Depends(obter_cadastro_marcado)],
) -> CadastroIdentidadeSaida:
    identidade = servico.obter_cadastro(sessao, cadastro_id)
    return CadastroIdentidadeSaida.de_identidade(
        identidade, servico.fator_registrado(sessao, identidade.id)
    )


@router.post("/{identidade_id}/canal/confirmacao", response_model=ConfirmacaoCanalSaida)
def confirmar_canal(
    identidade_id: UUID,
    dados: CodigoEntrada,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
    consulta_cnpj: Annotated[ConsultaCnpj, Depends(obter_consulta_cnpj)],
) -> ConfirmacaoCanalSaida:
    identidade, validacao = servico.confirmar_canal(
        sessao, identidade_id, cadastro_id, dados.codigo, consulta_cnpj
    )
    confirmado = validacao.resultado == ResultadoCodigo.confirmado
    return ConfirmacaoCanalSaida(
        confirmado=confirmado,
        motivo=None if confirmado else validacao.resultado.value,
        tentativas_restantes=validacao.tentativas_restantes,
        identidade=CadastroIdentidadeSaida.de_identidade(
            identidade, servico.fator_registrado(sessao, identidade.id)
        ),
    )


@router.post("/{identidade_id}/canal/codigo", status_code=204)
def reenviar_codigo(
    identidade_id: UUID, sessao: SessaoBanco, cadastro_id: CadastroDesteNavegador
) -> Response:
    servico.reenviar_codigo(sessao, identidade_id, cadastro_id)
    return Response(status_code=204)


@router.post("/{identidade_id}/empresa", response_model=VerificacoesSaida)
def refazer_empresa_e_qsa(
    identidade_id: UUID,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
    consulta_cnpj: Annotated[ConsultaCnpj, Depends(obter_consulta_cnpj)],
) -> VerificacoesSaida:
    identidade = servico.refazer_empresa_e_qsa(
        sessao, identidade_id, cadastro_id, consulta_cnpj
    )
    ultimas = servico.ultimas_verificacoes(sessao, identidade.id)
    return VerificacoesSaida.de_identidade(identidade, ultimas)


@router.post("/{identidade_id}/prova-de-vida", response_model=VerificacoesSaida)
def verificar_prova_de_vida(
    identidade_id: UUID,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
    prova_de_vida: Annotated[ProvaDeVida, Depends(obter_prova_de_vida)],
) -> VerificacoesSaida:
    identidade, url = servico.verificar_prova_de_vida(
        sessao, identidade_id, cadastro_id, prova_de_vida
    )
    ultimas = servico.ultimas_verificacoes(sessao, identidade.id)
    saida = VerificacoesSaida.de_identidade(identidade, ultimas)
    saida.url_prova_de_vida = url
    return saida


@router.post("/{identidade_id}/conta-inicial", response_model=VerificacoesSaida)
def verificar_conta_inicial(
    identidade_id: UUID,
    dados: ContaEntrada,
    sessao: SessaoBanco,
    cadastro_id: CadastroDesteNavegador,
    titularidade: Annotated[TitularidadeConta, Depends(obter_titularidade)],
) -> VerificacoesSaida:
    identidade = servico.verificar_conta_inicial(
        sessao, identidade_id, cadastro_id, dados, titularidade
    )
    ultimas = servico.ultimas_verificacoes(sessao, identidade.id)
    return VerificacoesSaida.de_identidade(identidade, ultimas)


@router.get("/{identidade_id}/verificacoes", response_model=VerificacoesSaida)
def obter_verificacoes(
    identidade_id: UUID, sessao: SessaoBanco, cadastro_id: CadastroDesteNavegador
) -> VerificacoesSaida:
    identidade, ultimas = servico.obter_verificacoes(sessao, identidade_id, cadastro_id)
    return VerificacoesSaida.de_identidade(identidade, ultimas)
