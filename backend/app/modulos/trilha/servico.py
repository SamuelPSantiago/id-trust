from uuid import UUID

from sqlalchemy.orm import Session

from app.modulos.trilha.modelos import EventoTrilha


def registrar_evento(
    sessao: Session,
    identidade_id: UUID,
    tipo: str,
    fonte: str,
    resultado: str,
    ator: str,
    dados: dict[str, str | int | bool | None] | None = None,
) -> EventoTrilha:
    """Única porta de escrita da trilha; eventos nunca são alterados nem apagados."""
    evento = EventoTrilha(
        identidade_id=identidade_id,
        tipo=tipo,
        fonte=fonte,
        resultado=resultado,
        ator=ator,
        dados=dados or {},
    )
    sessao.add(evento)
    sessao.flush()
    return evento
