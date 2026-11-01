from typing import Any

from app.provedores.formatos import mascarar_cpf_receita


def montar_empresa(
    cnpj: str, razao_social: str, socio: str, cpf_socio: str
) -> dict[str, Any]:
    return {
        "cnpj": cnpj,
        "razao_social": razao_social,
        "situacao_cadastral": 2,
        "descricao_situacao_cadastral": "ATIVA",
        "qsa": [
            {
                "identificador_de_socio": 2,
                "nome_socio": socio,
                "cnpj_cpf_do_socio": mascarar_cpf_receita(cpf_socio),
                "qualificacao_socio": "Sócio-Administrador",
            }
        ],
    }


EMPRESAS: dict[str, dict[str, Any]] = {
    empresa["cnpj"]: empresa
    for empresa in (
        montar_empresa(
            "11222333000181", "METALURGICA HORIZONTE LTDA", "ANA SOUZA", "12345678909"
        ),
        montar_empresa(
            "22333444000181",
            "TRANSPORTES VALE VERDE LTDA",
            "EDUARDO RAMOS",
            "33322211169",
        ),
        montar_empresa(
            "33444555000181",
            "EMBALAGENS PONTO CERTO LTDA",
            "CARLOS PEREIRA",
            "11144477735",
        ),
        montar_empresa(
            "44555666000181", "GRAFICA AURORA LTDA", "DANIELA COSTA", "22233344405"
        ),
    )
}

PROVA_DE_VIDA_AUTORIZADA: frozenset[str] = frozenset(
    {"12345678909", "98765432100", "22233344405"}
)


def montar_entrada_dict(
    ispb: str, agencia: str, numero: str, documento: str, nome: str
) -> dict[str, Any]:
    return {
        "Account": {
            "Participant": ispb,
            "Branch": agencia,
            "AccountNumber": numero,
            "AccountType": "CACC",
            "OpeningDate": "2020-01-15T00:00:00Z",
        },
        "Owner": {"Type": "LEGAL_PERSON", "TaxIdNumber": documento, "Name": nome},
    }


def montar_chave_cnpj(numero_conta: str, cnpj: str, nome: str) -> dict[str, Any]:
    return {
        "Key": cnpj,
        "KeyType": "CNPJ",
        **montar_entrada_dict("00000000", "0001", numero_conta, cnpj, nome),
    }


# Chave aleatória (EVP) da conta inicial do cenário 1 no seed.
CHAVE_ALEATORIA_HORIZONTE = "ed45202d-14de-4ada-932f-b738064e6595"

CHAVES_PIX: dict[str, dict[str, Any]] = {
    chave["Key"]: chave
    for chave in (
        montar_chave_cnpj("100001", "11222333000181", "METALURGICA HORIZONTE LTDA"),
        montar_chave_cnpj("100002", "22333444000181", "TRANSPORTES VALE VERDE LTDA"),
        montar_chave_cnpj("100003", "33444555000181", "EMBALAGENS PONTO CERTO LTDA"),
        montar_chave_cnpj("100004", "44555666000181", "GRAFICA AURORA LTDA"),
        {
            **montar_chave_cnpj(
                "100005", "11222333000181", "METALURGICA HORIZONTE LTDA"
            ),
            "Key": CHAVE_ALEATORIA_HORIZONTE,
            "KeyType": "EVP",
        },
    )
}

CONTAS: dict[tuple[str, str, str], dict[str, Any]] = {
    ("001", "1234", "567890"): montar_entrada_dict(
        "00000000", "1234", "567890", "11222333000181", "METALURGICA HORIZONTE LTDA"
    ),
    ("341", "4321", "987654"): montar_entrada_dict(
        "60701190", "4321", "987654", "55666777000181", "COMERCIAL SOMBRA LTDA"
    ),
}
