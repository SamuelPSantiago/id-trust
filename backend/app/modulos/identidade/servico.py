from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.erros import ErroDominio, NaoEncontrado, SemPermissao
from app.modulos.autenticacao import servico as autenticacao
from app.modulos.canal import servico as canal
from app.modulos.identidade.esquemas import IdentidadeEntrada
from app.modulos.identidade.modelos import Identidade, StatusIdentidade
from app.provedores.interfaces import ConsultaCnpj


class CnpjJaTemIdentidade(ErroDominio):
    status_http = 409
    codigo = "cnpj_ja_tem_identidade"

    def __init__(self) -> None:
        super().__init__("Este CNPJ já tem uma identidade no Id Trust.")


class CnpjNaoEncontrado(ErroDominio):
    status_http = 400
    codigo = "cnpj_nao_encontrado"

    def __init__(self) -> None:
        super().__init__("Não encontramos este CNPJ na Receita Federal.")


class CanalJaConfirmado(ErroDominio):
    status_http = 409
    codigo = "canal_ja_confirmado"

    def __init__(self) -> None:
        super().__init__("O canal desta identidade já foi confirmado.")


def iniciar_identidade(
    sessao: Session, dados: IdentidadeEntrada, consulta_cnpj: ConsultaCnpj
) -> Identidade:
    existente = sessao.scalar(
        select(Identidade.id).where(Identidade.cnpj == dados.cnpj)
    )
    if existente is not None:
        raise CnpjJaTemIdentidade()
    empresa = consulta_cnpj.consultar(dados.cnpj)
    if empresa is None:
        raise CnpjNaoEncontrado()
    identidade = Identidade(
        cnpj=dados.cnpj,
        razao_social=empresa.razao_social,
        status=StatusIdentidade.em_verificacao,
        canal_tipo=dados.canal_tipo,
        canal_original=dados.canal_destino,
    )
    sessao.add(identidade)
    try:
        sessao.flush()
    except IntegrityError as erro:
        raise CnpjJaTemIdentidade() from erro
    autenticacao.criar_representante(
        sessao, identidade.id, dados.nome, dados.cpf, dados.email
    )
    canal.enviar_codigo(
        sessao,
        identidade.id,
        identidade.canal_original,
        canal.FINALIDADE_CONFIRMAR_CANAL,
    )
    return identidade


def obter_cadastro(sessao: Session, identidade_id: UUID) -> Identidade:
    identidade = sessao.get(Identidade, identidade_id)
    if identidade is None:
        raise NaoEncontrado("Nenhum cadastro em andamento neste navegador.")
    return identidade


def obter_cadastro_pendente(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID
) -> Identidade:
    if identidade_id != cadastro_id:
        raise SemPermissao("Este cadastro não foi iniciado neste navegador.")
    identidade = sessao.get(Identidade, identidade_id, with_for_update=True)
    if identidade is None:
        raise SemPermissao("Este cadastro não foi iniciado neste navegador.")
    if identidade.canal_confirmado_em is not None:
        raise CanalJaConfirmado()
    return identidade


def confirmar_canal(
    sessao: Session, identidade_id: UUID, cadastro_id: UUID, codigo: str
) -> tuple[Identidade, canal.ValidacaoCodigo]:
    """Código errado volta como resultado, não exceção: o rollback de uma
    exceção apagaria a tentativa contada e liberaria força bruta."""
    identidade = obter_cadastro_pendente(sessao, identidade_id, cadastro_id)
    validacao = canal.validar_codigo(
        sessao, identidade.id, canal.FINALIDADE_CONFIRMAR_CANAL, codigo
    )
    if validacao.resultado == canal.ResultadoCodigo.confirmado:
        identidade.canal_confirmado_em = datetime.now(UTC)
        sessao.flush()
    return identidade, validacao


def reenviar_codigo(sessao: Session, identidade_id: UUID, cadastro_id: UUID) -> None:
    identidade = obter_cadastro_pendente(sessao, identidade_id, cadastro_id)
    canal.enviar_codigo(
        sessao,
        identidade.id,
        identidade.canal_original,
        canal.FINALIDADE_CONFIRMAR_CANAL,
    )
