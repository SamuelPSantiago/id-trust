from typing import Annotated, Any

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.core.erros import ErroDominio, NaoEncontrado
from app.core.limite import limitar
from app.modulos.identidade.rotas import ConsultanteAtivo
from app.modulos.oficial import demonstracao, rede, servico
from app.modulos.oficial.registro import registro_assinado

# Quem checa também é checado: verificar e decodificar exigem identidade ativa.
# Só o registro assinado é público, porque é a prova que qualquer um confere.
router = APIRouter(
    prefix="/oficial", tags=["oficial"], dependencies=[Depends(limitar(30, 60))]
)


class VerificarEntrada(BaseModel):
    valor: Annotated[str, Field(min_length=1, max_length=500)]


class DecodificarEntrada(BaseModel):
    # Hash de transação da Sepolia OU destino + calldata de uma ainda não assinada.
    hash: Annotated[str | None, Field(pattern=r"^0x[0-9a-fA-F]{64}$")] = None
    para: Annotated[str | None, Field(pattern=r"^0x[0-9a-fA-F]{40}$")] = None
    dados: Annotated[str, Field(pattern=r"^0x[0-9a-fA-F]*$", max_length=10_000)] = "0x"


class RedeIndisponivel(ErroDominio):
    status_http = 503
    codigo = "rede_indisponivel"


@router.get("/registro")
def obter_registro() -> dict[str, Any]:
    return registro_assinado() | {"contrato": rede.link_contrato()}


@router.post("/verificar")
def verificar(dados: VerificarEntrada, _usuario: ConsultanteAtivo) -> dict[str, Any]:
    return servico.verificar(dados.valor)


@router.post("/decodificar")
def decodificar(
    dados: DecodificarEntrada, _usuario: ConsultanteAtivo
) -> dict[str, Any]:
    if dados.hash:
        try:
            resultado = servico.decodificar_hash(dados.hash)
        except rede.RedeIndisponivel as erro:
            raise RedeIndisponivel(
                "Não consegui falar com a Sepolia agora. Tente de novo."
            ) from erro
        if resultado is None:
            raise NaoEncontrado("Transação não encontrada na Sepolia.")
        return resultado
    if not dados.para:
        raise ErroDominio("Informe o hash da transação ou o contrato de destino.")
    return servico.decodificar(dados.para, dados.dados)


@router.get("/avaliacao")
def avaliar(_usuario: ConsultanteAtivo) -> dict[str, Any]:
    return demonstracao.avaliar()
