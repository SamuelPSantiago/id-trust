"""Casos legítimos e de golpe da aba Laboratório: acertos e falsos positivos.

Fica fora do servico.py: é dado de demonstração e de teste, não regra do produto.
Todo golpe novo visto no protocolo de 30 minutos entra aqui e vira teste.
"""

from app.modulos.oficial.servico import decodificar, verificar

TOKEN = "0x1d7e0c3b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d"
CUSTODIA = "0x5a1e5e0f2b7c4d8e9a0b1c2d3e4f5a6b7c8d9e0f"
ENVENENADA = "0x5a1e5e9999999999999999999999999999999e0f"
GOLPISTA = "0xbad0000000000000000000000000000000c0ffee"
# A ID Trust não tem perfil em rede social: os casos de perfil usam uma
# empresa fictícia, que só existe aqui (fora do registro público e da Sepolia).
PERFIS_EXEMPLO = {
    "instagram:lojaexemplo": {"empresa": "Loja Exemplo (fictícia)", "cnpj": None}
}


def chamada(seletor: str, *valores: str | int) -> str:
    palavras = [
        v.removeprefix("0x").rjust(64, "0") if isinstance(v, str) else f"{v:064x}"
        for v in valores
    ]
    return "0x" + seletor + "".join(palavras)


EXEMPLOS = [
    # (rótulo, legítimo?, (aba, *entrada))
    ("Site oficial", True, ("link", "https://idtrust.kaibeapp.com/entrar")),
    ("Sem https://, direto no painel", True, ("link", "idtrust.kaibeapp.com/painel")),
    ("Domínio com a marca", False, ("link", "https://idtrust-suporte.com/pix")),
    ("Letra trocada", False, ("link", "https://1dtrust.kaibeapp.com/entrar")),
    ("Sem https", False, ("link", "http://idtrust.kaibeapp.com/entrar")),
    ("Truque do @", False, ("link", "https://idtrust.kaibeapp.com@golpe.ru/entrar")),
    ("Encurtador", False, ("link", "https://bit.ly/idtrust-premio")),
    ("Perfil oficial", True, ("perfil", "instagram", "@lojaexemplo")),
    ("Link do perfil oficial", True, ("perfil", None, "instagram.com/lojaexemplo")),
    ("Perfil de suporte falso", False, ("perfil", "instagram", "@lojaexemplo_suporte")),
    ("Letra trocada no @", False, ("perfil", "instagram", "@lojaexenplo")),
    ("Carteira de custódia", True, ("carteira", CUSTODIA)),
    ("Carteira envenenada", False, ("carteira", ENVENENADA)),
    ("Aviso oficial de golpe", True, ("comunicado", "IDT-9B2N-4T7C")),
    ("Código inventado", False, ("comunicado", "IDT-0000-0000")),
    (
        "Pagamento à custódia",
        True,
        ("assinar", TOKEN, chamada("a9059cbb", CUSTODIA, 100_000_000)),
    ),
    (
        "Autorização limitada",
        True,
        ("assinar", TOKEN, chamada("095ea7b3", CUSTODIA, 50_000_000)),
    ),
    ("Revogar autorização", True, ("assinar", TOKEN, chamada("095ea7b3", GOLPISTA, 0))),
    (
        "Aprovação ilimitada",
        False,
        ("assinar", TOKEN, chamada("095ea7b3", GOLPISTA, 2**256 - 1)),
    ),
    ("Liberar tudo", False, ("assinar", TOKEN, chamada("a22cb465", GOLPISTA, 1))),
    (
        "Envio a endereço envenenado",
        False,
        ("assinar", TOKEN, chamada("a9059cbb", ENVENENADA, 10**8)),
    ),
    ("Função desconhecida", False, ("assinar", GOLPISTA, "0xdeadbeef" + "00" * 32)),
]


def seguro(resultado: dict) -> bool:
    return resultado.get("oficial", resultado.get("risco") == "baixo")


def avaliar(registro: dict) -> dict:
    registro = registro | {"perfis": registro["perfis"] | PERFIS_EXEMPLO}
    casos = []
    for rotulo, legitimo, entrada in EXEMPLOS:
        aba, *valores = entrada
        if aba == "assinar":
            para, dados = valores
            resultado = decodificar(registro, para, dados)
            entrada_saida = {"para": para, "dados": dados}
        elif aba == "perfil":
            plataforma, valor = valores
            resultado = verificar(registro, aba, valor, plataforma)
            entrada_saida = {"valor": f"{plataforma or 'link'} · {valor}"}
        else:
            resultado = verificar(registro, aba, valores[0])
            entrada_saida = {"valor": valores[0]}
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
