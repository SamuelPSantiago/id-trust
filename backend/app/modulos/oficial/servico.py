"""Verificador "isto é oficial?" e decodificador de transações antes da assinatura."""

import ipaddress
import re
from decimal import Decimal
from urllib.parse import urlsplit

from app.modulos.oficial import rede
from app.modulos.oficial.registro import id_onchain, registro_confiavel

RE_CARTEIRA = re.compile(r"^0x[0-9a-fA-F]{40}$")
RE_CODIGO = re.compile(r"^IDT-[0-9A-Z]{4}-[0-9A-Z]{4}$")
RE_HASH_TX = re.compile(r"^0x[0-9a-fA-F]{64}$")
ENCURTADORES = {
    "bit.ly",
    "tinyurl.com",
    "cutt.ly",
    "encurtador.com.br",
    "t.co",
    "is.gd",
}
RISCOS = ["baixo", "atencao", "perigo"]
ILIMITADO = 2**255


# --- Verificador ---------------------------------------------------------------


def distancia(a: str, b: str) -> int:
    anterior = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        atual = [i]
        for j, cb in enumerate(b, 1):
            troca = anterior[j - 1] + (ca != cb)
            atual.append(min(anterior[j] + 1, atual[j - 1] + 1, troca))
        anterior = atual
    return anterior[-1]


def abreviar(endereco: str) -> str:
    return f"{endereco[:6]}…{endereco[-4:]}"


def imita_carteira(endereco: str, registro: dict) -> str | None:
    """Envenenamento de endereço: começo e fim iguais a um oficial, meio diferente."""
    for oficial in [*registro["carteiras"], *registro["contratos"]]:
        mesmas_pontas = oficial[:6] == endereco[:6] and oficial[-4:] == endereco[-4:]
        if oficial != endereco and mesmas_pontas:
            return oficial
    return None


def confirmar_onchain(resultado: dict, tipo: str, valor: str) -> dict:
    try:
        ativo = rede.consultar_registro(id_onchain(tipo, valor))
    except rede.RedeIndisponivel:
        resultado["alertas"].append(
            "Não consegui consultar a blockchain agora; "
            "resposta pelo registro assinado."
        )
        return resultado
    if ativo is None:
        return resultado
    resultado["onchain"] = {"confirmado": ativo, "link": rede.link_contrato()}
    if not ativo:
        resultado["oficial"] = False
        resultado["titulo"] = "Revogado: não é mais um canal oficial"
        resultado["alertas"].append(
            "Este canal foi revogado no registro da blockchain. Não use."
        )
    return resultado


def novo_resultado(tipo: str, oficial: bool, titulo: str, alertas: list[str]) -> dict:
    return {
        "tipo": tipo,
        "oficial": oficial,
        "titulo": titulo,
        "alertas": alertas,
        "onchain": None,
    }


def verificar_link(valor: str, registro: dict) -> dict:
    esquema = valor.split("://", 1)[0].lower() if "://" in valor else None
    try:
        partes = urlsplit(valor if esquema else "https://" + valor)
        host = (partes.hostname or "").rstrip(".")
    except ValueError:
        return novo_resultado(
            "link", False, "Link inválido", ["Não consegui ler o link."]
        )
    alertas = []
    try:
        ascii_ = host.encode("idna").decode()
    except UnicodeError:
        ascii_ = host
    if ascii_ != host or "xn--" in ascii_:
        alertas.append("Usa letras de outro alfabeto que imitam as nossas (homógrafo).")
    if "@" in partes.netloc:
        alertas.append("Tem um @ antes do domínio: o navegador ignora tudo antes dele.")
    try:
        ipaddress.ip_address(host)
        alertas.append("Aponta para um número de IP, e não para um domínio.")
    except ValueError:
        pass
    if host in ENCURTADORES:
        alertas.append("É um encurtador: esconde o destino. Nunca usamos encurtador.")

    dominio = next(
        (d for d in registro["dominios"] if host == d or host.endswith("." + d)), None
    )
    if dominio and not alertas:
        if esquema == "http":
            alertas.append("Nossos links sempre começam com https://.")
            return novo_resultado("link", False, "Link não reconhecido", alertas)
        resultado = novo_resultado("link", True, f"Link oficial ({dominio})", [])
        return confirmar_onchain(resultado, "dominio", dominio)

    rotulos = host.split(".")
    for oficial in registro["dominios"]:
        marca = oficial.split(".")[0]
        if marca in host.replace("-", "").replace(".", ""):
            alertas.append(
                f"Usa o nome “{marca}” num domínio que não é o nosso ({oficial})."
            )
        elif any(0 < distancia(r, marca) <= 2 for r in rotulos):
            alertas.append(f"Parece {oficial}, mas tem letras trocadas.")
    return novo_resultado("link", False, "Link não reconhecido", alertas)


def verificar_carteira(endereco: str, registro: dict) -> dict:
    endereco = endereco.lower()
    if endereco in registro["carteiras"]:
        resultado = novo_resultado(
            "carteira", True, registro["carteiras"][endereco], []
        )
        return confirmar_onchain(resultado, "carteira", endereco)
    if endereco in registro["contratos"]:
        nome = registro["contratos"][endereco]["nome"]
        resultado = novo_resultado("carteira", True, f"Contrato oficial: {nome}", [])
        return confirmar_onchain(resultado, "contrato", endereco)
    alertas = ["Não está no registro oficial. Não envie nada para ela."]
    if parecida := imita_carteira(endereco, registro):
        alertas.insert(
            0,
            f"Começa e termina igual à carteira oficial {abreviar(parecida)}, mas o "
            "meio é diferente: é golpe de endereço envenenado.",
        )
    return novo_resultado("carteira", False, "Carteira não reconhecida", alertas)


def verificar_codigo(codigo: str, registro: dict) -> dict:
    if codigo in registro["comunicados"]:
        resultado = novo_resultado("codigo", True, registro["comunicados"][codigo], [])
        return confirmar_onchain(resultado, "comunicado", codigo)
    alertas = ["Não emitimos nenhum comunicado com esse código."]
    if not RE_CODIGO.match(codigo):
        alertas.append("Nossos códigos têm o formato IDT-XXXX-XXXX.")
    return novo_resultado("codigo", False, "Comunicado não reconhecido", alertas)


def verificar(valor: str) -> dict:
    valor = valor.strip()
    registro = registro_confiavel()
    if RE_CARTEIRA.match(valor):
        return verificar_carteira(valor, registro)
    codigo = valor.upper().replace(" ", "")
    if codigo.startswith("IDT-"):
        return verificar_codigo(codigo, registro)
    if "." in valor:
        return verificar_link(valor, registro)
    return novo_resultado(
        "desconhecido",
        False,
        "Não reconheci o que foi colado",
        ["Cole um link, um código IDT-XXXX-XXXX ou um endereço de carteira 0x…"],
    )


# --- Decodificador -------------------------------------------------------------

FUNCOES = {
    "a9059cbb": ("transfer", ["address", "uint256"], ["destino", "quantia"]),
    "095ea7b3": ("approve", ["address", "uint256"], ["autorizado", "limite"]),
    "39509351": ("increaseAllowance", ["address", "uint256"], ["autorizado", "limite"]),
    "23b872dd": (
        "transferFrom",
        ["address", "address", "uint256"],
        ["origem", "destino", "quantia"],
    ),
    "a22cb465": ("setApprovalForAll", ["address", "bool"], ["operador", "liberado"]),
}


def nome_endereco(endereco: str, registro: dict) -> str:
    if endereco in registro["carteiras"]:
        return f"{registro['carteiras'][endereco]} ({abreviar(endereco)})"
    if endereco in registro["contratos"]:
        return f"{registro['contratos'][endereco]['nome']} ({abreviar(endereco)})"
    # Mais dígitos que o abreviado: o envenenamento copia justamente começo e fim.
    return f"um endereço desconhecido ({endereco[:12]}…{endereco[-10:]})"


def formatar_quantia(quantia: int, token: dict | None) -> str:
    simbolo = token["simbolo"] if token else "tokens"
    if quantia >= ILIMITADO:
        return f"uma quantidade ILIMITADA de {simbolo}"
    valor = Decimal(quantia).scaleb(-(token["decimais"] if token else 18)).normalize()
    return f"{format(valor, 'f').replace('.', ',')} {simbolo}"


def ler_parametros(corpo: str, tipos: list[str]) -> list | None:
    if len(corpo) < 64 * len(tipos):
        return None
    valores: list = []
    for i, tipo in enumerate(tipos):
        palavra = corpo[64 * i : 64 * (i + 1)]
        if tipo == "address":
            valores.append("0x" + palavra[24:])
        elif tipo == "bool":
            valores.append(int(palavra, 16) != 0)
        else:
            valores.append(int(palavra, 16))
    return valores


def decodificar(para: str, dados: str) -> dict:
    registro = registro_confiavel()
    para = para.lower()
    token = registro["contratos"].get(para)
    contrato_oficial = token is not None or para in registro["carteiras"]
    motivos: list[str] = []
    nivel = 0

    def subir(novo: str, motivo: str) -> None:
        nonlocal nivel
        nivel = max(nivel, RISCOS.index(novo))
        motivos.append(motivo)

    if not contrato_oficial:
        subir("atencao", f"O destino {abreviar(para)} não está no registro oficial.")

    hexa = dados.lower().removeprefix("0x")
    funcao, parametros = None, []
    if not hexa:
        resumo = f"Envia ETH direto para {nome_endereco(para, registro)}."
        if parecida := imita_carteira(para, registro):
            subir("perigo", f"Imita a carteira oficial {abreviar(parecida)}.")
    elif (assinatura := FUNCOES.get(hexa[:8])) and (
        valores := ler_parametros(hexa[8:], assinatura[1])
    ) is not None:
        funcao, tipos, nomes = assinatura
        parametros = [
            {"nome": n, "valor": str(v)} for n, v in zip(nomes, valores, strict=True)
        ]
        resumo = analisar(funcao, valores, token, registro, subir)
    else:
        resumo = (
            "Não sei o que essa transação faz. "
            "Se você não esperava por ela, não assine."
        )
        subir(
            "atencao" if contrato_oficial else "perigo",
            "Função desconhecida: a carteira não consegue explicar o efeito.",
        )

    if not motivos:
        motivos.append("Contrato oficial e nenhum sinal de risco no que será assinado.")
    return {
        "contrato": {
            "endereco": para,
            "nome": token["nome"] if token else None,
            "oficial": contrato_oficial,
        },
        "funcao": funcao,
        "parametros": parametros,
        "resumo": resumo,
        "risco": RISCOS[nivel],
        "motivos": motivos,
    }


def analisar(
    funcao: str, valores: list, token: dict | None, registro: dict, subir
) -> str:
    def conhecido(endereco: str) -> bool:
        return endereco in registro["carteiras"] or endereco in registro["contratos"]

    def checar_destino(destino: str) -> None:
        if parecida := imita_carteira(destino, registro):
            subir("perigo", f"O destino imita a carteira oficial {abreviar(parecida)}.")
        elif not conhecido(destino):
            subir("atencao", "Destino fora do registro oficial: confira o endereço.")

    if funcao in ("approve", "increaseAllowance"):
        autorizado, limite = valores
        quem = nome_endereco(autorizado, registro)
        if limite == 0:
            return f"Cancela a autorização que {quem} tinha sobre seus tokens."
        if limite >= ILIMITADO:
            subir(
                "perigo" if not conhecido(autorizado) else "atencao",
                "Autorização ilimitada: o autorizado pode levar todo o saldo, a "
                "qualquer momento, sem pedir de novo.",
            )
        if not conhecido(autorizado):
            subir("perigo", "Quem recebe a autorização não está no registro oficial.")
        return (
            f"Você autoriza {quem} a tirar até {formatar_quantia(limite, token)} "
            "da sua carteira, sem pedir de novo."
        )
    if funcao == "setApprovalForAll":
        operador, liberado = valores
        quem = nome_endereco(operador, registro)
        if not liberado:
            return f"Retira o acesso de {quem} a todos os seus ativos deste contrato."
        subir(
            "perigo" if not conhecido(operador) else "atencao",
            "Libera TODOS os seus ativos deste contrato de uma vez.",
        )
        return f"Você dá a {quem} controle sobre todos os seus ativos deste contrato."
    if funcao == "transfer":
        destino, quantia = valores
        checar_destino(destino)
        return (
            f"Sai {formatar_quantia(quantia, token)} da sua carteira para "
            f"{nome_endereco(destino, registro)}."
        )
    origem, destino, quantia = valores
    checar_destino(destino)
    return (
        f"Move {formatar_quantia(quantia, token)} de {nome_endereco(origem, registro)} "
        f"para {nome_endereco(destino, registro)}."
    )


def decodificar_hash(hash_tx: str) -> dict | None:
    tx = rede.buscar_transacao(hash_tx)
    if tx is None or not tx["para"]:
        return None
    resultado = decodificar(tx["para"], tx["dados"] or "0x")
    resultado["link"] = f"{rede.EXPLORADOR}/tx/{hash_tx}"
    return resultado


# --- Casos de demonstração e taxa de acerto ------------------------------------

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
