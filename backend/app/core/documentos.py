def calcular_digito(digitos: str, pesos: list[int]) -> str:
    resto = sum(int(d) * p for d, p in zip(digitos, pesos, strict=True)) % 11
    return "0" if resto < 2 else str(11 - resto)


def cnpj_valido(cnpj: str) -> bool:
    if len(cnpj) != 14 or not cnpj.isascii() or not cnpj.isdigit():
        return False
    if len(set(cnpj)) == 1:
        return False
    pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
    primeiro = calcular_digito(cnpj[:12], pesos[1:])
    segundo = calcular_digito(cnpj[:12] + primeiro, pesos)
    return cnpj[12:] == primeiro + segundo


def cpf_valido(cpf: str) -> bool:
    if len(cpf) != 11 or not cpf.isascii() or not cpf.isdigit():
        return False
    if len(set(cpf)) == 1:
        return False
    primeiro = calcular_digito(cpf[:9], list(range(10, 1, -1)))
    segundo = calcular_digito(cpf[:9] + primeiro, list(range(11, 1, -1)))
    return cpf[9:] == primeiro + segundo
