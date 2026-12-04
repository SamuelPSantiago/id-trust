"""Limite por IP e rota (janela deslizante) contra força bruta e sobrecarga."""

import logging
import time
from collections import defaultdict, deque
from collections.abc import Callable

from fastapi import Request

from app.core.erros import ErroDominio

logger = logging.getLogger("idtrust")

# shortcut: memória do processo; com mais de um worker/instância, mova para o Redis.
janelas: dict[str, deque[float]] = defaultdict(deque)


class MuitasRequisicoes(ErroDominio):
    status_http = 429
    codigo = "muitas_requisicoes"


def limitar(maximo: int, janela_segundos: int) -> Callable[[Request], None]:
    def verificar(request: Request) -> None:
        rota = getattr(request.scope.get("route"), "path", request.url.path)
        ip = request.client.host if request.client else "desconhecido"
        chave = f"{rota}|{ip}"
        agora = time.monotonic()
        janela = janelas[chave]
        while janela and janela[0] <= agora - janela_segundos:
            janela.popleft()
        if len(janela) >= maximo:
            # Alerta de incidente: o monitoramento dispara em cima desta linha.
            logger.warning("INCIDENTE limite excedido rota=%s ip=%s", rota, ip)
            raise MuitasRequisicoes(
                "Muitas tentativas em pouco tempo. Espere um pouco e tente de novo."
            )
        janela.append(agora)

    return verificar
