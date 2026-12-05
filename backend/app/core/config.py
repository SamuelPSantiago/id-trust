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
    # Mostra as contas do seed e o código TOTP delas no portal, para jurados testarem.
    modo_demo: bool = False
    didit_api_key: str = ""
    didit_workflow_id: str = ""
    didit_callback_url: str = "http://localhost:5173/cadastro"
    # Carteira oficial: assina o registro e é dona do contrato RegistroOficial.
    chave_privada_sepolia: str = ""
    registro_contrato: str = ""
    sepolia_rpc_url: str = "https://ethereum-sepolia-rpc.publicnode.com"

    @field_validator("secret_key")
    @classmethod
    def validar_secret_key(cls, valor: str) -> str:
        # Com a chave do exemplo, qualquer um forja o cookie de sessão.
        if len(valor) < 32 or valor == "troque-por-um-valor-aleatorio":
            raise ValueError(
                "SECRET_KEY fraca: use 32+ caracteres aleatórios "
                '(python -c "import secrets; print(secrets.token_urlsafe(48))")'
            )
        return valor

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
