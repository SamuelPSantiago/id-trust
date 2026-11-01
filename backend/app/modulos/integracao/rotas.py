from datetime import date
from typing import Annotated, Any
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.banco import SessaoBanco
from app.core.erros import NaoAutenticado, NaoEncontrado
from app.core.seguranca import PapelSessao, UsuarioSessao, exigir_papel
from app.modulos.autenticacao.modelos import AcaoSensivel
from app.modulos.autenticacao.servico import (
    consumir_elevacao,
    obter_representante_da_sessao,
)
from app.modulos.identidade.modelos import Identidade
from app.modulos.integracao import servico
from app.modulos.integracao.esquemas import (
    BoletoEntrada,
    ChaveApiGerada,
    ChaveApiSaida,
    ContaFornecedorEntrada,
    FornecedorSaida,
    IntegracoesSaida,
    TesteWebhookSaida,
    ValidacaoBoletoSaida,
    ValidacaoContaSaida,
    WebhookEntrada,
    WebhookSaida,
    WebhookSalvo,
    ler_cnpj,
)
from app.modulos.integracao.modelos import DestinoWebhook

# --- Painel: o representante logado configura as integrações da empresa ---

router = APIRouter(prefix="/integracoes", tags=["integracoes"])

RepresentanteLogado = Annotated[
    UsuarioSessao, Depends(exigir_papel(PapelSessao.representante))
]


def identidade_do_representante(sessao: Session, usuario: UsuarioSessao) -> UUID:
    return obter_representante_da_sessao(sessao, usuario.usuario_id).identidade_id


@router.get("", response_model=IntegracoesSaida)
def obter_integracoes(
    sessao: SessaoBanco, usuario: RepresentanteLogado
) -> IntegracoesSaida:
    identidade_id = identidade_do_representante(sessao, usuario)
    chave = servico.chave_vigente(sessao, identidade_id)
    return IntegracoesSaida(
        chave_api=ChaveApiSaida.model_validate(chave) if chave else None,
        webhooks=[
            WebhookSaida.model_validate(w)
            for w in servico.listar_webhooks(sessao, identidade_id)
        ],
    )


@router.post("/chave-api", response_model=ChaveApiGerada, status_code=201)
def gerar_chave_api(
    sessao: SessaoBanco, usuario: RepresentanteLogado
) -> ChaveApiGerada:
    identidade_id = identidade_do_representante(sessao, usuario)
    consumir_elevacao(sessao, usuario.usuario_id, AcaoSensivel.gerenciar_integracoes)
    registro, chave = servico.gerar_chave(sessao, identidade_id)
    return ChaveApiGerada(
        prefixo=registro.prefixo, criada_em=registro.criada_em, chave=chave
    )


@router.post("/chave-api/revogar", status_code=204)
def revogar_chave_api(sessao: SessaoBanco, usuario: RepresentanteLogado) -> Response:
    servico.revogar_chaves(sessao, identidade_do_representante(sessao, usuario))
    return Response(status_code=204)


@router.post("/webhooks/{destino}", response_model=WebhookSalvo)
def salvar_webhook(
    destino: DestinoWebhook,
    dados: WebhookEntrada,
    sessao: SessaoBanco,
    usuario: RepresentanteLogado,
) -> WebhookSalvo:
    identidade_id = identidade_do_representante(sessao, usuario)
    consumir_elevacao(sessao, usuario.usuario_id, AcaoSensivel.gerenciar_integracoes)
    webhook, segredo = servico.salvar_webhook(sessao, identidade_id, destino, dados.url)
    return WebhookSalvo(
        **WebhookSaida.model_validate(webhook).model_dump(), segredo=segredo
    )


@router.post("/webhooks/{destino}/remover", status_code=204)
def remover_webhook(
    destino: DestinoWebhook, sessao: SessaoBanco, usuario: RepresentanteLogado
) -> Response:
    identidade_id = identidade_do_representante(sessao, usuario)
    sessao.delete(servico.obter_webhook(sessao, identidade_id, destino))
    return Response(status_code=204)


@router.post("/webhooks/{destino}/teste", response_model=TesteWebhookSaida)
def testar_webhook(
    destino: DestinoWebhook, sessao: SessaoBanco, usuario: RepresentanteLogado
) -> TesteWebhookSaida:
    identidade_id = identidade_do_representante(sessao, usuario)
    webhook = servico.obter_webhook(sessao, identidade_id, destino)
    entrega = servico.Entrega(webhook.id, webhook.url, webhook.segredo_cifrado)
    status = servico.entregar(entrega, "teste", {"destino": destino.value})
    return TesteWebhookSaida(entregue=200 <= status < 300, status_http=status)


# --- API pública: o sistema da empresa consulta com a chave de acesso ---

api_router = APIRouter(prefix="/v1", tags=["api-v1"])

portador = HTTPBearer(
    auto_error=False, description="Chave de acesso gerada em Integrações > API."
)


def obter_consultante(
    sessao: SessaoBanco,
    credencial: Annotated[HTTPAuthorizationCredentials | None, Depends(portador)],
) -> Identidade:
    if credencial is None:
        raise NaoAutenticado("Envie a chave de acesso no cabeçalho Authorization.")
    return servico.autenticar_chave(sessao, credencial.credentials)


Consultante = Annotated[Identidade, Depends(obter_consultante)]


def avisar_webhooks(
    tarefas: BackgroundTasks,
    sessao: Session,
    consultante: Identidade,
    evento: str,
    dados: dict[str, Any],
) -> None:
    entregas = servico.montar_entregas(sessao, consultante.id)
    if entregas:
        tarefas.add_task(servico.entregar_a_todos, entregas, evento, dados)


@api_router.get("/fornecedores/{cnpj}", response_model=FornecedorSaida)
def consultar_fornecedor(
    cnpj: str, sessao: SessaoBanco, consultante: Consultante
) -> dict[str, Any]:
    try:
        cnpj = ler_cnpj(cnpj)
    except ValueError as erro:
        raise NaoEncontrado("CNPJ inválido.") from erro
    fornecedor = servico.buscar_fornecedor(sessao, cnpj)
    if fornecedor is None:
        raise NaoEncontrado("Este CNPJ não tem identidade no Id Trust.")
    return servico.descrever_fornecedor(fornecedor)


@api_router.post("/validacoes/boleto", response_model=ValidacaoBoletoSaida)
def validar_boleto(
    dados: BoletoEntrada,
    sessao: SessaoBanco,
    consultante: Consultante,
    tarefas: BackgroundTasks,
) -> dict[str, Any]:
    resultado = servico.validar_boleto(
        sessao,
        consultante,
        dados.cnpj_fornecedor,
        dados.linha_digitavel,
        dados.cnpj_beneficiario,
        date.today(),
    )
    avisar_webhooks(tarefas, sessao, consultante, "validacao.boleto", resultado)
    return resultado


@api_router.post("/validacoes/conta", response_model=ValidacaoContaSaida)
def validar_conta(
    dados: ContaFornecedorEntrada,
    sessao: SessaoBanco,
    consultante: Consultante,
    tarefas: BackgroundTasks,
) -> dict[str, Any]:
    resultado = servico.validar_conta(
        sessao, consultante, dados.cnpj_fornecedor, dados.conta
    )
    avisar_webhooks(tarefas, sessao, consultante, "validacao.conta", resultado)
    return resultado
