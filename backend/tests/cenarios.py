from dataclasses import dataclass


@dataclass(frozen=True)
class ContaCenario:
    banco: str
    agencia: str
    numero: str


@dataclass(frozen=True)
class Cenario:
    cnpj: str
    razao_social: str
    representante_nome: str
    representante_cpf: str
    representante_email: str
    conta_inicial: str | ContaCenario  # str = chave Pix


# Titular 11222333000181: troca aplicada (critério 6).
CONTA_MESMO_TITULAR = ContaCenario("001", "1234", "56789-0")
# Titular 55666777000181: troca barrada (critério 5).
CONTA_OUTRO_TITULAR = ContaCenario("341", "4321", "98765-4")

CENARIO_APROVADO = Cenario(
    cnpj="11222333000181",
    razao_social="METALURGICA HORIZONTE LTDA",
    representante_nome="Ana Souza",
    representante_cpf="12345678909",
    representante_email="ana@horizonte.exemplo.com.br",
    conta_inicial="11222333000181",
)

CENARIO_FORA_DO_QSA = Cenario(
    cnpj="22333444000181",
    razao_social="TRANSPORTES VALE VERDE LTDA",
    representante_nome="Bruno Lima",
    representante_cpf="98765432100",
    representante_email="bruno@valeverde.exemplo.com.br",
    conta_inicial="22333444000181",
)

CENARIO_PROVA_PENDENTE = Cenario(
    cnpj="33444555000181",
    razao_social="EMBALAGENS PONTO CERTO LTDA",
    representante_nome="Carlos Pereira",
    representante_cpf="11144477735",
    representante_email="carlos@pontocerto.exemplo.com.br",
    conta_inicial="33444555000181",
)

CENARIO_OUTRO_TITULAR = Cenario(
    cnpj="44555666000181",
    razao_social="GRAFICA AURORA LTDA",
    representante_nome="Daniela Costa",
    representante_cpf="22233344405",
    representante_email="daniela@aurora.exemplo.com.br",
    conta_inicial=CONTA_OUTRO_TITULAR,
)
