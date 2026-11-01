from sqlalchemy.orm import Session

from app.modulos.vinculo.modelos import Pagador


def criar_pagador(sessao: Session, cnpj: str, nome: str) -> Pagador:
    pagador = Pagador(cnpj=cnpj, nome=nome)
    sessao.add(pagador)
    sessao.flush()
    return pagador
