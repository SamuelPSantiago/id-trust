from functools import lru_cache

from cryptography.fernet import Fernet
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Configuracao(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    secret_key: str
    chave_criptografia: str
    cookie_secure: bool = True
    sessao_ttl_segundos: int = 28800
    webauthn_rp_id: str = "localhost"
    webauthn_rp_name: str = "Id Trust"
    webauthn_origin: str = "http://localhost:5173"
    provedores: str = "simulado"
    elevacao_ttl_segundos: int = 300
    codigo_livre_demo: bool = False
    didit_api_key: str = ""
    didit_workflow_id: str = ""
    didit_callback_url: str = "http://localhost:5173/cadastro"

    @field_validator("chave_criptografia")
    @classmethod
    def validar_chave_criptografia(cls, valor: str) -> str:
        try:
            Fernet(valor)
        except ValueError as erro:
            raise ValueError(
                "CHAVE_CRIPTOGRAFIA não é uma chave Fernet válida"
            ) from erro
        return valor


@lru_cache
def obter_configuracao() -> Configuracao:
    return Configuracao()
