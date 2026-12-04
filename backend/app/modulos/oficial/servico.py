"""Verificador de canais oficiais e decodificador de transações antes da assinatura.

As funções recebem o registro já conferido (registro_confiavel): uma leitura do
banco por requisição, e a assinatura checada antes de responder.
"""

import ipaddress
from decimal import Decimal
from urllib.parse import urlsplit

from app.modulos.oficial import rede
from app.modulos.oficial.canais import (
    ENCURTADORES,
    RE_CARTEIRA,
    RE_CODIGO,
    CanalInvalido,
    normalizar_codigo,
    normalizar_perfil,
)
from app.modulos.oficial.registro import id_onchain

RISCOS = ["baixo", "atencao", "perigo"]
ILIMITADO = 2**255
NOME_PLATAFORMA = {
    "instagram": "Instagram",
    "x": "X",
    "linkedin": "LinkedIn",
    "tiktok": "TikTok",
    "facebook": "Facebook",
    "youtube": "YouTube",
}
# Marcas curtas casariam com muita coisa ("abc" em "abcdario.com"): ficam de fora.
MARCA_MINIMA = 4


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
        situacao = rede.consultar_registro(id_onchain(tipo, valor))
    except rede.RedeIndisponivel:
        resultado["alertas"].append(
            "Não consegui consultar a blockchain agora; "
            "resposta pelo registro assinado."
        )
        return resultado
    # "ausente": recém-cadastrado, a transação ainda está na fila da rede.
    if situacao in (None, "ausente"):
        return resultado
    resultado["onchain"] = {
        "confirmado": situacao == "ativo",
        "link": rede.link_contrato(),
    }
    if situacao == "revogado":
        resultado["oficial"] = False
        resultado["empresa"] = None
        resultado["titulo"] = "Revogado: não é mais um canal oficial"
        resultado["alertas"].append(
            "Este canal foi revogado no registro da blockchain. Não use."
        )
    return resultado


def novo_resultado(
    tipo: str,
    oficial: bool,
    titulo: str,
    alertas: list[str],
    empresa: dict | None = None,
) -> dict:
    return {
        "tipo": tipo,
        "oficial": oficial,
        "titulo": titulo,
        "alertas": alertas,
        "empresa": empresa,
        "onchain": None,
    }


def empresa_de(dono: dict) -> dict:
    return {"nome": dono["empresa"], "cnpj": dono["cnpj"]}


def verificar_link(valor: str, registro: dict) -> dict:
    valor = valor.strip()
    esquema = valor.split("://", 1)[0].lower() if "://" in valor else None
    try:
        partes = urlsplit(valor if esquema else "https://" + valor)
        host = (partes.hostname or "").rstrip(".")
    except ValueError:
        host = ""
    if "." not in host:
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
        alertas.append("É um encurtador: esconde o destino. Empresa séria não usa.")

    dominio = next(
        (d for d in registro["dominios"] if host == d or host.endswith("." + d)), None
    )
    if dominio and not alertas:
        dono = registro["dominios"][dominio]
        if esquema == "http":
            alertas.append("Sites oficiais sempre começam com https://.")
            return novo_resultado("link", False, "Link não reconhecido", alertas)
        resultado = novo_resultado(
            "link",
            True,
            f"Site oficial de {dono['empresa']} ({dominio})",
            [],
            empresa_de(dono),
        )
        return confirmar_onchain(resultado, "dominio", dominio)

    rotulos = host.split(".")
    for oficial, dono in registro["dominios"].items():
        marca = oficial.split(".")[0]
        if len(marca) < MARCA_MINIMA:
            continue
        if marca in host.replace("-", "").replace(".", ""):
            alertas.append(
                f"Usa o nome “{marca}” num domínio que não é o de "
                f"{dono['empresa']} ({oficial})."
            )
        elif any(0 < distancia(r, marca) <= 2 for r in rotulos):
            alertas.append(f"Parece {oficial}, mas tem letras trocadas.")
    return novo_resultado("link", False, "Link não reconhecido", alertas)


def verificar_perfil(plataforma: str | None, valor: str, registro: dict) -> dict:
    try:
        plataforma, perfil = normalizar_perfil(plataforma, valor)
    except CanalInvalido as erro:
        return novo_resultado("perfil", False, "Perfil inválido", [erro.mensagem])
    rede_social = NOME_PLATAFORMA[plataforma]
    chave = f"{plataforma}:{perfil}"
    if dono := registro["perfis"].get(chave):
        resultado = novo_resultado(
            "perfil",
            True,
            f"Perfil oficial de {dono['empresa']} no {rede_social}",
            [],
            empresa_de(dono),
        )
        return confirmar_onchain(resultado, "perfil", chave)

    alertas = []
    for oficial, dono in registro["perfis"].items():
        rede_oficial, nome = oficial.split(":", 1)
        if len(nome) < MARCA_MINIMA:
            continue
        if nome in perfil.replace("_", "").replace(".", "").replace("-", ""):
            alertas.append(
                f"Usa o nome @{nome}, mas o perfil oficial de {dono['empresa']} "
                f"é @{nome} no {NOME_PLATAFORMA[rede_oficial]}."
            )
        elif rede_oficial == plataforma and 0 < distancia(perfil, nome) <= 2:
            alertas.append(
                f"Parece @{nome}, de {dono['empresa']}, mas tem letras trocadas."
            )
    alertas.append(
        "Nenhuma empresa verificada cadastrou este perfil. "
        "Não negocie nem pague por ele."
    )
    return novo_resultado("perfil", False, "Perfil não reconhecido", alertas)


def verificar_carteira(valor: str, registro: dict) -> dict:
    endereco = valor.strip().lower()
    if not RE_CARTEIRA.match(endereco):
        return novo_resultado(
            "carteira",
            False,
            "Endereço inválido",
            ["Endereço de carteira tem 0x seguido de 40 dígitos."],
        )
    if dono := registro["carteiras"].get(endereco):
        titulo = dono.get("rotulo") or "Carteira oficial"
        resultado = novo_resultado(
            "carteira", True, f"{titulo} · {dono['empresa']}", [], empresa_de(dono)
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


def verificar_comunicado(valor: str, registro: dict) -> dict:
    codigo = normalizar_codigo(valor)
    if dono := registro["comunicados"].get(codigo):
        resultado = novo_resultado(
            "comunicado",
            True,
            f"Comunicado de {dono['empresa']}: {dono['titulo']}",
            [],
            empresa_de(dono),
        )
        return confirmar_onchain(resultado, "comunicado", codigo)
    alertas = ["Nenhuma empresa verificada emitiu um comunicado com esse código."]
    if not RE_CODIGO.match(codigo):
        alertas.append("Os códigos têm o formato IDT-XXXX-XXXX.")
    return novo_resultado("comunicado", False, "Comunicado não reconhecido", alertas)


def verificar(
    registro: dict, tipo: str, valor: str, plataforma: str | None = None
) -> dict:
    if tipo == "perfil":
        return verificar_perfil(plataforma, valor, registro)
    if tipo == "carteira":
        return verificar_carteira(valor, registro)
    if tipo == "comunicado":
        return verificar_comunicado(valor, registro)
    return verificar_link(valor, registro)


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
    if dono := registro["carteiras"].get(endereco):
        nome = dono.get("rotulo") or f"carteira oficial de {dono['empresa']}"
        return f"{nome} ({abreviar(endereco)})"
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


def decodificar(registro: dict, para: str, dados: str) -> dict:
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


def decodificar_hash(registro: dict, hash_tx: str) -> dict | None:
    tx = rede.buscar_transacao(hash_tx)
    if tx is None or not tx["para"]:
        return None
    resultado = decodificar(registro, tx["para"], tx["dados"] or "0x")
    resultado["link"] = f"{rede.EXPLORADOR}/tx/{hash_tx}"
    return resultado
