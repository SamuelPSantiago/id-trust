import hashlib
import hmac
import secrets
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from enum import StrEnum
from uuid import UUID

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import obter_configuracao
from app.modulos.canal.modelos import ConfirmacaoCanal, MensagemCaixaSaida

CODIGO_TTL = timedelta(minutes=10)
MAX_TENTATIVAS = 5
FINALIDADE_CONFIRMAR_CANAL = "confirmar_canal"


class ResultadoCodigo(StrEnum):
    confirmado = "confirmado"
    codigo_incorreto = "codigo_incorreto"
    codigo_expirado = "codigo_expirado"
    tentativas_esgotadas = "tentativas_esgotadas"
    sem_codigo_ativo = "sem_codigo_ativo"


@dataclass(frozen=True)
class ValidacaoCodigo:
    resultado: ResultadoCodigo
    tentativas_restantes: int | None


def calcular_hash(confirmacao_id: UUID, codigo: str) -> str:
    chave = obter_configuracao().secret_key.encode()
    mensagem = f"{confirmacao_id}:{codigo}".encode()
    return hmac.new(chave, mensagem, hashlib.sha256).hexdigest()


def enviar_codigo(
    sessao: Session, identidade_id: UUID, destino: str, finalidade: str
) -> None:
    agora = datetime.now(UTC)
    sessao.execute(
        update(ConfirmacaoCanal)
        .where(
            ConfirmacaoCanal.identidade_id == identidade_id,
            ConfirmacaoCanal.finalidade == finalidade,
            ConfirmacaoCanal.usada_em.is_(None),
            ConfirmacaoCanal.invalidada_em.is_(None),
        )
        .values(invalidada_em=agora)
    )
    codigo = f"{secrets.randbelow(10**6):06d}"
    # O hash depende do id, que só existe depois do flush.
    confirmacao = ConfirmacaoCanal(
        identidade_id=identidade_id,
        finalidade=finalidade,
        destino=destino,
        codigo_hash="",
        expira_em=agora + CODIGO_TTL,
        criada_em=agora,
    )
    sessao.add(confirmacao)
    sessao.flush()
    confirmacao.codigo_hash = calcular_hash(confirmacao.id, codigo)
    sessao.add(
        MensagemCaixaSaida(
            destino=destino,
            assunto="Código de confirmação do Id Trust",
            corpo=f"Seu código de confirmação é {codigo}. Ele vale por 10 minutos.",
        )
    )
    sessao.flush()


def validar_codigo(
    sessao: Session, identidade_id: UUID, finalidade: str, codigo: str
) -> ValidacaoCodigo:
    """Erro conta tentativa e é devolvido como resultado, não exceção, para o
    incremento sobreviver ao commit. O código em claro só existe na mensagem."""
    confirmacao = sessao.scalars(
        select(ConfirmacaoCanal)
        .where(
            ConfirmacaoCanal.identidade_id == identidade_id,
            ConfirmacaoCanal.finalidade == finalidade,
            ConfirmacaoCanal.usada_em.is_(None),
            ConfirmacaoCanal.invalidada_em.is_(None),
        )
        .order_by(ConfirmacaoCanal.criada_em.desc())
        .limit(1)
        .with_for_update()
    ).first()
    if confirmacao is None:
        return ValidacaoCodigo(ResultadoCodigo.sem_codigo_ativo, None)
    agora = datetime.now(UTC)
    # Atalho da demo: desliga a prova do canal, nunca ligar em produção.
    if obter_configuracao().codigo_livre_demo:
        confirmacao.usada_em = agora
        sessao.flush()
        return ValidacaoCodigo(ResultadoCodigo.confirmado, None)
    if confirmacao.tentativas >= MAX_TENTATIVAS:
        return ValidacaoCodigo(ResultadoCodigo.tentativas_esgotadas, 0)
    if agora > confirmacao.expira_em:
        return ValidacaoCodigo(ResultadoCodigo.codigo_expirado, None)
    if hmac.compare_digest(
        confirmacao.codigo_hash, calcular_hash(confirmacao.id, codigo)
    ):
        confirmacao.usada_em = agora
        sessao.flush()
        return ValidacaoCodigo(ResultadoCodigo.confirmado, None)
    confirmacao.tentativas += 1
    sessao.flush()
    if confirmacao.tentativas >= MAX_TENTATIVAS:
        return ValidacaoCodigo(ResultadoCodigo.tentativas_esgotadas, 0)
    return ValidacaoCodigo(
        ResultadoCodigo.codigo_incorreto, MAX_TENTATIVAS - confirmacao.tentativas
    )


def listar_caixa_saida(sessao: Session, limite: int = 50) -> list[MensagemCaixaSaida]:
    return list(
        sessao.scalars(
            select(MensagemCaixaSaida)
            .order_by(MensagemCaixaSaida.criada_em.desc())
            .limit(limite)
        )
    )
