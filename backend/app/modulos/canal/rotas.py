from fastapi import APIRouter

from app.core.banco import SessaoBanco
from app.modulos.canal import servico
from app.modulos.canal.esquemas import ListaMensagensSaida, MensagemSaida

router = APIRouter(prefix="/caixa-de-saida", tags=["canal"])


# Pública de propósito: simula o e-mail e o SMS da demo (v1).
@router.get("", response_model=ListaMensagensSaida)
def listar_caixa_saida(sessao: SessaoBanco) -> ListaMensagensSaida:
    mensagens = servico.listar_caixa_saida(sessao)
    return ListaMensagensSaida(
        itens=[MensagemSaida.model_validate(mensagem) for mensagem in mensagens]
    )
