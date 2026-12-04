from datetime import datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Response
from pydantic import BaseModel, Field

from app.core.banco import SessaoBanco
from app.core.erros import ErroDominio, NaoEncontrado
from app.core.limite import limitar
from app.modulos.autenticacao.modelos import AcaoSensivel
from app.modulos.autenticacao.servico import consumir_elevacao
from app.modulos.identidade.rotas import ConsultanteAtivo
from app.modulos.integracao.rotas import identidade_do_representante
from app.modulos.oficial import canais, demonstracao, rede, servico
from app.modulos.oficial.modelos import TipoCanal
from app.modulos.oficial.registro import registro_assinado, registro_confiavel

# Quem checa também é checado: verificar e decodificar exigem identidade ativa.
# Só o registro assinado é público, porque é a prova que qualquer um confere.
router = APIRouter(
    prefix="/oficial", tags=["oficial"], dependencies=[Depends(limitar(30, 60))]
)

Texto = Annotated[str, Field(min_length=1, max_length=500)]


class VerificarEntrada(BaseModel):
    tipo: Literal["link", "perfil", "carteira", "comunicado"] = "link"
    valor: Texto
    plataforma: Annotated[str | None, Field(max_length=20)] = None


class DecodificarEntrada(BaseModel):
    # Hash de transação da Sepolia OU destino + calldata de uma ainda não assinada.
    hash: Annotated[str | None, Field(pattern=r"^0x[0-9a-fA-F]{64}$")] = None
    para: Annotated[str | None, Field(pattern=r"^0x[0-9a-fA-F]{40}$")] = None
    dados: Annotated[str, Field(pattern=r"^0x[0-9a-fA-F]*$", max_length=10_000)] = "0x"


class CanalEdicao(BaseModel):
    plataforma: Annotated[str | None, Field(max_length=20)] = None
    # Vazio no comunicado: o código é gerado por nós.
    valor: Annotated[str, Field(max_length=200)] = ""
    titulo: Annotated[str | None, Field(max_length=200)] = None


class CanalEntrada(CanalEdicao):
    tipo: TipoCanal


class CanalSaida(BaseModel):
    id: UUID
    tipo: TipoCanal
    plataforma: str
    valor: str
    titulo: str | None
    criado_em: datetime
    transacao: str | None


class RedeIndisponivel(ErroDominio):
    status_http = 503
    codigo = "rede_indisponivel"


def saida(canal) -> CanalSaida:
    return CanalSaida(
        id=canal.id,
        tipo=canal.tipo,
        plataforma=canal.plataforma,
        valor=canal.valor,
        titulo=canal.titulo,
        criado_em=canal.criado_em,
        transacao=rede.link_transacao(canal.tx_registro),
    )


@router.get("/registro")
def obter_registro(sessao: SessaoBanco) -> dict[str, Any]:
    return registro_assinado(sessao) | {"contrato": rede.link_contrato()}


@router.post("/verificar")
def verificar(
    dados: VerificarEntrada, sessao: SessaoBanco, _usuario: ConsultanteAtivo
) -> dict[str, Any]:
    return servico.verificar(
        registro_confiavel(sessao), dados.tipo, dados.valor, dados.plataforma
    )


@router.post("/decodificar")
def decodificar(
    dados: DecodificarEntrada, sessao: SessaoBanco, _usuario: ConsultanteAtivo
) -> dict[str, Any]:
    registro = registro_confiavel(sessao)
    if dados.hash:
        try:
            resultado = servico.decodificar_hash(registro, dados.hash)
        except rede.RedeIndisponivel as erro:
            raise RedeIndisponivel(
                "Não consegui falar com a Sepolia agora. Tente de novo."
            ) from erro
        if resultado is None:
            raise NaoEncontrado("Transação não encontrada na Sepolia.")
        return resultado
    if not dados.para:
        raise ErroDominio("Informe o hash da transação ou o contrato de destino.")
    return servico.decodificar(registro, dados.para, dados.dados)


@router.get("/avaliacao")
def avaliar(sessao: SessaoBanco, _usuario: ConsultanteAtivo) -> dict[str, Any]:
    return demonstracao.avaliar(registro_confiavel(sessao))


# --- Canais da empresa ---------------------------------------------------------
# Ver é livre para quem está verificado; mudar pede reautenticação (passkey ou
# código do app), como em Integrações: sessão roubada não cadastra canal falso.


@router.get("/canais", response_model=list[CanalSaida])
def listar_canais(sessao: SessaoBanco, usuario: ConsultanteAtivo) -> list[CanalSaida]:
    identidade_id = identidade_do_representante(sessao, usuario)
    return [saida(c) for c in canais.listar(sessao, identidade_id)]


@router.post("/canais", response_model=CanalSaida, status_code=201)
def adicionar_canal(
    dados: CanalEntrada, sessao: SessaoBanco, usuario: ConsultanteAtivo
) -> CanalSaida:
    identidade_id = identidade_do_representante(sessao, usuario)
    consumir_elevacao(sessao, usuario.usuario_id, AcaoSensivel.gerenciar_canais)
    canal = canais.adicionar(
        sessao, identidade_id, dados.tipo, dados.plataforma, dados.valor, dados.titulo
    )
    return saida(canal)


@router.post("/canais/{canal_id}", response_model=CanalSaida)
def editar_canal(
    canal_id: UUID,
    dados: CanalEdicao,
    sessao: SessaoBanco,
    usuario: ConsultanteAtivo,
) -> CanalSaida:
    identidade_id = identidade_do_representante(sessao, usuario)
    consumir_elevacao(sessao, usuario.usuario_id, AcaoSensivel.gerenciar_canais)
    canal = canais.editar(
        sessao, identidade_id, canal_id, dados.plataforma, dados.valor, dados.titulo
    )
    return saida(canal)


@router.post("/canais/{canal_id}/remover", status_code=204)
def remover_canal(
    canal_id: UUID, sessao: SessaoBanco, usuario: ConsultanteAtivo
) -> Response:
    identidade_id = identidade_do_representante(sessao, usuario)
    consumir_elevacao(sessao, usuario.usuario_id, AcaoSensivel.gerenciar_canais)
    canais.remover(sessao, identidade_id, canal_id)
    return Response(status_code=204)
