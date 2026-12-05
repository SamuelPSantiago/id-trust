# Id Trust

O Id Trust confirma que uma empresa é quem diz ser antes de alguém pagar a ela. A empresa
valida o CNPJ, o representante, a prova de vida e a conta bancária. Depois disso, clientes e
parceiros conferem boletos e chaves Pix contra os dados verificados, e os canais oficiais da
empresa ficam registrados para quem quiser checar um link, perfil ou carteira.

Projeto do **Hacklab Glina · Desafio 10**.

## Como rodar

Você precisa de Docker, [uv](https://docs.astral.sh/uv/), Python 3.12 e Node 20.19+.

1. Copie o `.env` de exemplo:

   ```bash
   cp backend/.env.exemplo backend/.env
   ```

2. Preencha `SECRET_KEY` e `CHAVE_CRIPTOGRAFIA` no `backend/.env`. O próprio arquivo traz o
   comando que gera cada uma.

3. Suba o banco e a API:

   ```bash
   docker compose up -d db
   cd backend && uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py
   ```

4. Em outro terminal, suba o site:

   ```bash
   cd frontend && npm install && npm run dev
   ```

Abra **http://localhost:5173**. Use sempre esse endereço, e não o da API (porta 8000): o login
só funciona quando site e API estão na mesma origem.

## Testes

Os testes usam um banco separado, para não mexer nos dados da demo. Crie uma vez:

```bash
docker compose exec db createdb -U idtrust idtrust_teste
```

E rode:

```bash
cd backend && uv run pytest
```

## Integrações

Com a identidade ativa, a empresa gera uma chave de API em **Painel > Integrações** e pode
conectar o ERP e o CRM por webhook. A API confere um boleto, diz se uma conta ou chave Pix é a
verificada e informa o status de um fornecedor. O manual completo fica em
http://localhost:8000/api/docs.

## Publicar (Dokploy)

Crie uma aplicação **Docker Compose** com o arquivo `docker-compose.prod.yml` e aponte o
domínio para o serviço `front`, porta `80`. Copie o `.env.exemplo` da raiz para a aba
**Environment** e preencha os valores.
