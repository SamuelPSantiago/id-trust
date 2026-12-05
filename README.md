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

2. Gere uma chave e cole em `CHAVE_CRIPTOGRAFIA`, no `backend/.env`:

   ```bash
   cd backend && uv run python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
   ```

3. Suba o banco e a API (em `backend/`):

   ```bash
   docker compose up -d db
   uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py
   ```

4. Em outro terminal, suba o site:

   ```bash
   cd frontend && npm install && npm run dev
   ```

Abra **http://localhost:5173**. Use sempre esse endereço, e não o da API (porta 8000): o login
só funciona quando site e API estão na mesma origem.

## Demonstração

Para preencher o banco com quatro empresas de exemplo (em `backend/`):

```bash
uv run python -m app.seed --cenarios
```

> **Atenção:** esse comando apaga todos os dados do banco antes de criar os exemplos. Sem
> `--cenarios`, ele só apaga, e o cadastro pode ser feito ao vivo.

Para entrar, vá em `/entrar` com o CNPJ e o código de um app autenticador cadastrado com o
segredo `IDTRUSTDEMOSEED2` (o mesmo para as quatro).

| CNPJ             | Empresa                     | O que mostra                                         |
| ---------------- | --------------------------- | ---------------------------------------------------- |
| `11222333000181` | METALURGICA HORIZONTE LTDA  | Passa em tudo: identidade ativa                      |
| `22333444000181` | TRANSPORTES VALE VERDE LTDA | Representante (Bruno Lima) não é sócio da empresa    |
| `33444555000181` | EMBALAGENS PONTO CERTO LTDA | Prova de vida ainda pendente                         |
| `44555666000181` | GRAFICA AURORA LTDA         | Conta bancária de outra empresa: fica em revisão     |

Os representantes, para o cadastro ao vivo: Ana Souza (`12345678909`), Bruno Lima
(`98765432100`), Carlos Pereira (`11144477735`) e Daniela Costa (`22233344405`). Qualquer outro
CPF fica com a prova de vida pendente, e um CNPJ fora da tabela não é encontrado.

Contas para testar a troca de conta bancária:

- Banco `001`, agência `1234`, conta `56789-0`: é da Metalúrgica Horizonte, a troca é aceita.
- Banco `341`, agência `4321`, conta `98765-4`: é de outra empresa (Comercial Sombra), a troca é
  barrada.
- A chave Pix de cada empresa é o próprio CNPJ.

Para consultar CNPJs reais na Receita (via BrasilAPI), coloque `PROVEDORES=cnpj_real` no
`backend/.env`. Eles aparecem com os dados verdadeiros, mas não chegam a ficar ativos.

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
domínio para o serviço `front`, porta `80`. Na aba **Environment**:

| Variável             | Valor                                                                 |
| -------------------- | --------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`  | senha do banco, só letras e números                                   |
| `SECRET_KEY`         | um texto aleatório longo                                              |
| `CHAVE_CRIPTOGRAFIA` | a chave gerada no passo 2; se trocar, os dados já gravados se perdem |
| `WEBAUTHN_RP_ID`     | o domínio, sem `https://` (ex.: `idtrust.exemplo.com.br`)             |
| `WEBAUTHN_ORIGIN`    | o endereço completo (ex.: `https://idtrust.exemplo.com.br`)           |
| `CODIGO_LIVRE_DEMO`  | opcional: `true` aceita qualquer código de confirmação                |
| `SEED_CENARIOS`      | opcional: `true` cria as empresas de exemplo no primeiro deploy       |
