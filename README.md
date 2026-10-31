# Id Trust

## Backend

### Pré-requisitos

- Docker
- [uv](https://docs.astral.sh/uv/)
- Python 3.12

### Subir o ambiente

1. Crie o `.env` a partir do modelo:

   ```bash
   cp backend/.env.exemplo backend/.env
   ```

2. Gere a chave de criptografia e cole o valor em `CHAVE_CRIPTOGRAFIA` no `backend/.env`:

   ```bash
   cd backend
   uv run python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   cd ..
   ```

3. Suba o Postgres:

   ```bash
   docker compose up -d db
   ```

4. Instale as dependências, aplique as migrações e suba a API:

   ```bash
   cd backend && uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py
   ```

5. Confira se a API está no ar:

   ```bash
   curl http://localhost:8000/api/saude
   # {"status":"ok"}
   ```

A documentação da API fica em `http://localhost:8000/api/docs`.

### Criar uma migração

Dentro de `backend/`, depois de criar ou alterar os modelos em `app/modulos/<nome>/modelos.py`:

```bash
uv run alembic revision --autogenerate -m "cria_<tabela>"
```
