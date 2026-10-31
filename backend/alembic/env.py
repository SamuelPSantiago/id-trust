import importlib
import importlib.util
import pkgutil
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool

import app.modulos
from alembic import context
from app.core.banco import Base
from app.core.config import obter_configuracao

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

config.set_main_option(
    "sqlalchemy.url", obter_configuracao().database_url.replace("%", "%%")
)

# Cada módulo registra os modelos em Base.metadata ao ser importado, e assim o
# --autogenerate enxerga os modelos novos sem editar este arquivo.
for modulo in pkgutil.iter_modules(app.modulos.__path__):
    nome_modelos = f"app.modulos.{modulo.name}.modelos"
    if importlib.util.find_spec(nome_modelos) is not None:
        importlib.import_module(nome_modelos)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
