"""Casos legítimos e de golpe da aba Laboratório: acertos e falsos positivos.

Fica fora do servico.py: é dado de demonstração e de teste, não regra do produto.
Todo golpe novo visto no protocolo de 30 minutos entra aqui e vira teste.
"""

from app.modulos.oficial.servico import decodificar, verificar

TOKEN = "0x1d7e0c3b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d"
CUSTODIA = "0x5a1e5e0f2b7c4d8e9a0b1c2d3e4f5a6b7c8d9e0f"
ENVENENADA = "0x5a1e5e9999999999999999999999999999999e0f"
GOLPISTA = "0xbad0000000000000000000000000000000c0ffee"


def chamada(seletor: str, *valores: str | int) -> str:
    palavras = [
        v.removeprefix("0x").rjust(64, "0") if isinstance(v, str) else f"{v:064x}"
        for v in valores
    ]
    return "0x" + seletor + "".join(palavras)


EXEMPLOS = [
    # (rótulo, legítimo?, entrada)
    ("Site oficial", True, "https://idtrust.com.br/entrar"),
    ("Subdomínio oficial", True, "app.idtrust.com.br/painel"),
    ("Carteira de custódia", True, CUSTODIA),
    ("Aviso oficial de golpe", True, "IDT-9B2N-4T7C"),
    ("Domínio com a marca", False, "https://idtrust-suporte.com/pix"),
    ("Letra trocada", False, "https://1dtrust.com.br/entrar"),
    ("Sem https", False, "http://idtrust.com.br/entrar"),
    ("Truque do @", False, "https://idtrust.com.br@golpe.ru/entrar"),
    ("Encurtador", False, "https://bit.ly/idtrust-premio"),
    ("Carteira envenenada", False, ENVENENADA),
    ("Código inventado", False, "IDT-0000-0000"),
    ("Pagamento à custódia", True, (TOKEN, chamada("a9059cbb", CUSTODIA, 100_000_000))),
    ("Autorização limitada", True, (TOKEN, chamada("095ea7b3", CUSTODIA, 50_000_000))),
    ("Revogar autorização", True, (TOKEN, chamada("095ea7b3", GOLPISTA, 0))),
    ("Aprovação ilimitada", False, (TOKEN, chamada("095ea7b3", GOLPISTA, 2**256 - 1))),
    ("Liberar tudo", False, (TOKEN, chamada("a22cb465", GOLPISTA, 1))),
    (
        "Envio a endereço envenenado",
        False,
        (TOKEN, chamada("a9059cbb", ENVENENADA, 10**8)),
    ),
    ("Função desconhecida", False, (GOLPISTA, "0xdeadbeef" + "00" * 32)),
]


def seguro(resultado: dict) -> bool:
    return resultado.get("oficial", resultado.get("risco") == "baixo")


def avaliar() -> dict:
    casos = []
    for rotulo, legitimo, entrada in EXEMPLOS:
        if isinstance(entrada, tuple):
            resultado = decodificar(*entrada)
            entrada_saida = {"para": entrada[0], "dados": entrada[1]}
        else:
            resultado = verificar(entrada)
            entrada_saida = {"valor": entrada}
        casos.append(
            {
                "rotulo": rotulo,
                "legitimo": legitimo,
                "entrada": entrada_saida,
                "acertou": seguro(resultado) == legitimo,
                "resultado": resultado,
            }
        )
    legitimos = [c for c in casos if c["legitimo"]]
    maliciosos = [c for c in casos if not c["legitimo"]]
    return {
        "casos": casos,
        "acertos": sum(c["acertou"] for c in casos),
        "total": len(casos),
        "falsos_positivos": sum(not c["acertou"] for c in legitimos),
        "legitimos": len(legitimos),
        "falsos_negativos": sum(not c["acertou"] for c in maliciosos),
        "maliciosos": len(maliciosos),
    }
