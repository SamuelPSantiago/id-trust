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

## Frontend

React + Vite + TypeScript, em `frontend/`.

### Pré-requisito

- Node 20.19+ ou 22.12+

### Rodar em desenvolvimento

```bash
cd frontend
npm install
npm run dev
```

O front abre em `http://localhost:5173`. As chamadas a `/api` vão por proxy para o backend em
`http://localhost:8000`. Para apontar para outro endereço, defina `API_PROXY_TARGET`:

```bash
API_PROXY_TARGET=http://localhost:9000 npm run dev
```

Acesse o sistema sempre por `http://localhost:5173`, e não pela porta do backend: a sessão (cookie)
e a passkey dependem de front e API estarem na mesma origem. Por isso a porta 5173 é fixa; se ela
estiver ocupada, o `npm run dev` falha em vez de subir em outra porta.

### Scripts

| Script                 | O que faz                                            |
| ---------------------- | ---------------------------------------------------- |
| `npm run lint`         | ESLint                                               |
| `npm run typecheck`    | Checagem de tipos do TypeScript                      |
| `npm run format`       | Formata o código com Prettier                        |
| `npm run format:check` | Confere a formatação sem alterar arquivos            |
| `npm run build`        | Checa os tipos e gera o build de produção em `dist/` |
