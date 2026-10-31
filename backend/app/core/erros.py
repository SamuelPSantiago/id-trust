class ErroDominio(Exception):
    status_http = 400
    codigo = "erro_dominio"

    def __init__(self, mensagem: str):
        super().__init__(mensagem)
        self.mensagem = mensagem


class NaoEncontrado(ErroDominio):
    status_http = 404
    codigo = "nao_encontrado"


class NaoAutenticado(ErroDominio):
    status_http = 401
    codigo = "nao_autenticado"


class SemPermissao(ErroDominio):
    status_http = 403
    codigo = "sem_permissao"


class BancoIndisponivel(ErroDominio):
    status_http = 503
    codigo = "banco_indisponivel"
