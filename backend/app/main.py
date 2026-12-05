import logging
from typing import Any

from fastapi import APIRouter, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException
from starlette.middleware.sessions import SessionMiddleware

from app.core.banco import SessaoBanco, verificar_banco
from app.core.config import obter_configuracao
from app.core.erros import ErroDominio
from app.modulos.autenticacao import rotas as autenticacao_rotas
from app.modulos.identidade import rotas as identidade_rotas
from app.modulos.integracao import rotas as integracao_rotas
from app.modulos.oficial import rotas as oficial_rotas
from app.provedores.selecao import obter_provedores

config = obter_configuracao()
obter_provedores()
logger = logging.getLogger("idtrust")

LOCAIS_DE_ENTRADA = {"body", "query", "path", "header", "cookie"}

app = FastAPI(
    title="Id Trust",
    docs_url="/api/docs",
    redoc_url=None,
    openapi_url="/api/openapi.json",
)
app.add_middleware(
    SessionMiddleware,
    secret_key=config.secret_key,
    session_cookie="idtrust_sessao",
    max_age=config.sessao_ttl_segundos,
    same_site="lax",
    https_only=config.cookie_secure,
    path="/",
)


def montar_erro(
    status_http: int,
    codigo: str,
    mensagem: str,
    detalhes: list[dict[str, str]] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    erro: dict[str, Any] = {"codigo": codigo, "mensagem": mensagem}
    if detalhes is not None:
        erro["detalhes"] = detalhes
    return JSONResponse(
        status_code=status_http, content={"erro": erro}, headers=headers
    )


def formatar_campo(loc: tuple[int | str, ...]) -> str:
    partes = list(loc)
    if partes and partes[0] in LOCAIS_DE_ENTRADA:
        partes = partes[1:]
    return ".".join(str(parte) for parte in partes)


@app.exception_handler(ErroDominio)
def tratar_erro_dominio(request: Request, erro: ErroDominio) -> JSONResponse:
    return montar_erro(erro.status_http, erro.codigo, erro.mensagem)


@app.exception_handler(RequestValidationError)
def tratar_dados_invalidos(
    request: Request, erro: RequestValidationError
) -> JSONResponse:
    # Só campo e mensagem: input e ctx ecoariam o valor enviado (CPF, conta).
    detalhes = [
        {"campo": formatar_campo(tuple(item["loc"])), "mensagem": item["msg"]}
        for item in erro.errors()
    ]
    return montar_erro(422, "dados_invalidos", "Dados inválidos.", detalhes)


@app.exception_handler(HTTPException)
def tratar_erro_http(request: Request, erro: HTTPException) -> JSONResponse:
    if erro.status_code == 404:
        codigo, mensagem = "nao_encontrado", "Recurso não encontrado."
    elif erro.status_code == 405:
        codigo, mensagem = "metodo_nao_permitido", "Método não permitido."
    else:
        codigo, mensagem = "erro_http", str(erro.detail)
    return montar_erro(erro.status_code, codigo, mensagem, headers=erro.headers)


@app.exception_handler(Exception)
def tratar_erro_inesperado(request: Request, erro: Exception) -> JSONResponse:
    # O Starlette chama este handler fora do except: o traceback vem de exc_info.
    logger.exception(
        "Erro não tratado em %s %s", request.method, request.url.path, exc_info=erro
    )
    return montar_erro(500, "erro_interno", "Erro interno.")


api = APIRouter(prefix="/api")


@api.get("/saude", tags=["saude"])
def consultar_saude(sessao: SessaoBanco) -> dict[str, str]:
    verificar_banco(sessao)
    return {"status": "ok"}


api.include_router(identidade_rotas.router)
api.include_router(autenticacao_rotas.router)
api.include_router(integracao_rotas.router)
api.include_router(integracao_rotas.api_router)
api.include_router(oficial_rotas.router)
app.include_router(api)
