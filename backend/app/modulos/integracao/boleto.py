import re
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal

BASE_FATOR_ORIGINAL = date(1997, 10, 7)
# O fator chegou a 9999 em 21/02/2025 e recomeçou em 1000 no dia seguinte (FEBRABAN).
BASE_FATOR_REINICIADO = date(2025, 2, 22)


class BoletoInvalido(ValueError):
    pass


@dataclass(frozen=True)
class Boleto:
    codigo_barras: str
    banco: str  # código COMPE do banco emissor
    valor: Decimal | None  # None: boleto sem valor impresso
    vencimento: date | None  # None: boleto sem vencimento (fator 0000)


def modulo10(numeros: str) -> int:
    soma = 0
    for posicao, digito in enumerate(reversed(numeros)):
        produto = int(digito) * (2 if posicao % 2 == 0 else 1)
        soma += produto // 10 + produto % 10
    return (10 - soma % 10) % 10


def modulo11(numeros: str) -> int:
    soma = sum(int(d) * (2 + i % 8) for i, d in enumerate(reversed(numeros)))
    digito = 11 - soma % 11
    return 1 if digito in (0, 10, 11) else digito


def calcular_vencimento(fator: int, hoje: date) -> date | None:
    if fator == 0:
        return None
    candidatos = [BASE_FATOR_ORIGINAL + timedelta(days=fator)]
    if fator >= 1000:
        candidatos.append(BASE_FATOR_REINICIADO + timedelta(days=fator - 1000))
    # O mesmo fator vale nos dois ciclos; o boleto em circulação é o do mais próximo.
    return min(candidatos, key=lambda data: abs((data - hoje).days))


def ler_boleto(entrada: str, hoje: date) -> Boleto:
    """Aceita a linha digitável (47 dígitos) ou o código de barras (44) de um boleto
    bancário, com ou sem pontos e espaços, e confere todos os dígitos verificadores."""
    digitos = re.sub(r"\D", "", entrada)
    if len(digitos) == 48 or (len(digitos) == 44 and digitos.startswith("8")):
        raise BoletoInvalido(
            "Este é um boleto de arrecadação (conta de consumo ou tributo), "
            "não um boleto de fornecedor."
        )
    if len(digitos) == 47:
        campos = (
            (digitos[0:9], digitos[9]),
            (digitos[10:20], digitos[20]),
            (digitos[21:31], digitos[31]),
        )
        if any(modulo10(campo) != int(dv) for campo, dv in campos):
            raise BoletoInvalido("A linha digitável tem um dígito errado.")
        codigo = (
            digitos[0:4]
            + digitos[32]
            + digitos[33:47]
            + digitos[4:9]
            + digitos[10:20]
            + digitos[21:31]
        )
    elif len(digitos) == 44:
        codigo = digitos
    else:
        raise BoletoInvalido(
            "Informe a linha digitável (47 dígitos) ou o código de barras (44 dígitos)."
        )
    if modulo11(codigo[:4] + codigo[5:]) != int(codigo[4]):
        raise BoletoInvalido("O dígito verificador geral do boleto não confere.")
    centavos = int(codigo[9:19])
    return Boleto(
        codigo_barras=codigo,
        banco=codigo[:3],
        valor=Decimal(centavos).scaleb(-2) if centavos else None,
        vencimento=calcular_vencimento(int(codigo[5:9]), hoje),
    )
