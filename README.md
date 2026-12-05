# Id Trust

> **Hacklab Glina · Desafio 10:** canais oficiais cadastrados pelas empresas, verificador de
> link, perfil, carteira e comunicado, decodificador de transações, contrato `RegistroOficial`
> na Sepolia e laboratório de segurança. Veja
> [docs/desafio-10](docs/desafio-10/README.md).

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

### Recriar os cenários da demo

Dentro de `backend/`, com o Postgres no ar e depois de `uv run alembic upgrade head`:

```bash
uv run python -m app.seed
```

> **Atenção:** o seed apaga **todos os dados** do banco (todas as tabelas, menos a
> `alembic_version`). Todo ensaio parte do mesmo banco vazio.

Para ver a área logada com a validação já percorrida, use `--cenarios`. Ele cria os quatro
cenários da tabela abaixo pelo fluxo real (canal, empresa e QSA, prova de vida, conta inicial),
cada um parando onde o fluxo dele para:

```bash
uv run python -m app.seed --cenarios
```

| Cenário                      | Status ao fim do seed | Camadas                                                     |
| ---------------------------- | --------------------- | ----------------------------------------------------------- |
| 1. Passa em todas as camadas | `ativa`               | todas aprovadas                                             |
| 2. Representante fora do QSA | `em_revisao`          | empresa aprovada · QSA reprovado                            |
| 3. Prova de vida pendente    | `em_verificacao`      | empresa e QSA aprovados · prova de vida pendente            |
| 4. Conta de outro titular    | `em_revisao`          | empresa, QSA e prova de vida aprovados · titularidade reprovada |

As quatro contas entram em `/entrar` com o CNPJ e o código de um app autenticador cadastrado
com o segredo `IDTRUSTDEMOSEED2` (o mesmo para todas). Como esses CNPJs já ficam com
identidade, o cadastro ao vivo da demo pede o seed sem `--cenarios`.

Existe um tipo de conta só: a identidade do CNPJ, que recebe como fornecedor e consulta como
pagador. Ela é criada em `/cadastro` e acessada em `/entrar`; a área logada fica em
`/painel`. Nenhuma conta entra no seed: na demo, o representante cria a identidade. Os
provedores simulados (`PROVEDORES=simulado`) respondem de forma fixa para os
dados abaixo.

**CNPJs** (todos com situação `ATIVA`):

| Cenário                      | CNPJ             | Razão social                | Representante (nome · CPF)     | QSA (nome · CPF mascarado)     | Prova de vida |
| ---------------------------- | ---------------- | --------------------------- | ------------------------------ | ------------------------------ | ------------- |
| 1. Passa em todas as camadas | `11222333000181` | METALURGICA HORIZONTE LTDA  | Ana Souza · `12345678909`      | ANA SOUZA · `***456789**`      | autorizada    |
| 2. Representante fora do QSA | `22333444000181` | TRANSPORTES VALE VERDE LTDA | Bruno Lima · `98765432100`     | EDUARDO RAMOS · `***222111**`  | autorizada    |
| 3. Prova de vida pendente    | `33444555000181` | EMBALAGENS PONTO CERTO LTDA | Carlos Pereira · `11144477735` | CARLOS PEREIRA · `***444777**` | pendente      |
| 4. Conta de outro titular    | `44555666000181` | GRAFICA AURORA LTDA         | Daniela Costa · `22233344405`  | DANIELA COSTA · `***333444**`  | autorizada    |

Qualquer CPF fora da tabela fica com a prova de vida `pendente`. Um CNPJ fora da tabela não
é encontrado.

**Contas e chaves Pix** (titularidade):

| Conta ou chave                               | Titular                                        | Uso na demo                                                               |
| -------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------- |
| Chave Pix `11222333000181`                   | `11222333000181` · METALURGICA HORIZONTE LTDA  | Conta inicial do cenário 1                                                |
| Chave Pix aleatória `ed45202d-14de-4ada-932f-b738064e6595` | `11222333000181` · METALURGICA HORIZONTE LTDA | Conta inicial do cenário 1 no `seed --cenarios` |
| Chave Pix `22333444000181`                   | `22333444000181` · TRANSPORTES VALE VERDE LTDA | Conta inicial do cenário 2                                                |
| Chave Pix `33444555000181`                   | `33444555000181` · EMBALAGENS PONTO CERTO LTDA | Conta inicial do cenário 3                                                |
| Chave Pix `44555666000181`                   | `44555666000181` · GRAFICA AURORA LTDA         | Disponível, não usada no roteiro                                          |
| Banco `001`, agência `1234`, conta `56789-0` | `11222333000181` · METALURGICA HORIZONTE LTDA  | Troca aplicada (critério 6)                                               |
| Banco `341`, agência `4321`, conta `98765-4` | `55666777000181` · COMERCIAL SOMBRA LTDA       | Conta inicial do cenário 4 e troca barrada (passo 4 da demo e critério 5) |

Uma conta ou chave fora da tabela não tem titular encontrado.

### Testes

Os testes usam um banco próprio, `idtrust_teste`, no mesmo Postgres do `docker-compose`. Ele
é criado automaticamente quando o volume `dados_postgres` é novo. Se você já tinha o volume
antes, crie o banco uma vez:

```bash
docker compose exec db createdb -U idtrust idtrust_teste
```

Para rodar, com o Postgres no ar:

```bash
cd backend && uv run pytest
```

- `SECRET_KEY` e `CHAVE_CRIPTOGRAFIA` vêm do `backend/.env`.
- O banco vem de `DATABASE_URL_TESTE` (padrão:
  `postgresql+psycopg://idtrust:idtrust@localhost:5432/idtrust_teste`), nunca da
  `DATABASE_URL`. O `pytest` se recusa a rodar contra um banco sem o sufixo `_teste`, e assim o
  banco `idtrust` da demo nunca é tocado.
- Todas as tabelas são truncadas antes de cada teste.

### CI

O GitHub Actions (`.github/workflows/ci.yml`) roda a cada push, em qualquer branch, os mesmos
passos que você pode rodar localmente:

```bash
# backend (com um Postgres de serviço)
cd backend
uv run ruff check .
uv run ruff format --check .
uv run pytest

# frontend
cd frontend
npm run lint
npm run typecheck
```

### Consulta real de CNPJ (opcional)

Para mostrar dados verdadeiros de uma empresa, ligue o modo `cnpj_real` em `backend/.env`:

```bash
PROVEDORES=cnpj_real
```

- Os CNPJs da tabela de cenários continuam respondidos pelo simulado, sem acesso à rede.
- Os outros CNPJs consultam a [BrasilAPI](https://brasilapi.com.br/docs) (situação
  cadastral e QSA da Receita) e exigem acesso à internet.
- Um CNPJ real não chega a `ativa`: a prova de vida e a titularidade continuam simuladas e
  só conhecem os cenários.
- A meta de 500 ms do RNF1 não vale neste modo, porque depende do tempo da BrasilAPI.
- Com a BrasilAPI fora do ar, a consulta responde 503 com o código
  `consulta_cnpj_indisponivel`.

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

## Integrações

Em **Painel > Integrações**, a empresa gera a chave da API e conecta os webhooks do ERP e do
CRM. As duas ações pedem reautenticação. A chave e o segredo do webhook ficam no card, cifrados no
banco, e podem ser copiados quando precisar.
A chave só é gerada com a identidade `ativa`.

### API

A chave vai no cabeçalho `Authorization: Bearer idt_…`. O contrato completo está em `/api/docs`.

| Endpoint                          | Para quê                                                              |
| --------------------------------- | --------------------------------------------------------------------- |
| `POST /api/v1/validacoes/boleto`  | Lê a linha digitável e confere beneficiário e banco com o fornecedor  |
| `POST /api/v1/validacoes/conta`   | Diz se a conta ou chave Pix informada é a verificada, sem devolvê-la  |
| `GET /api/v1/fornecedores/{cnpj}` | Status da identidade do fornecedor                                    |

```bash
curl -X POST http://localhost:8000/api/v1/validacoes/boleto \
  -H "Authorization: Bearer $CHAVE" -H 'Content-Type: application/json' \
  -d '{"cnpj_fornecedor": "11222333000181", "linha_digitavel": "…", "cnpj_beneficiario": "11222333000181"}'
```

O `resultado` do boleto é um destes:

- `confere`
- `atencao`: o banco emissor é diferente do banco da conta verificada.
- `diverge`: o beneficiário é outro CNPJ (golpe do boleto adulterado).
- `nao_verificado`: o fornecedor não tem identidade ativa.
- `invalido`: dígito errado na linha digitável, ou boleto de arrecadação.

### Webhooks (ERP e CRM)

Cada validação feita pela API chega por `POST` à URL configurada (só `https` e endereço
público), com o corpo `{"evento", "ocorrido_em", "dados"}`. Para conferir que veio do Id Trust,
compare o cabeçalho `X-IdTrust-Assinatura` com o HMAC-SHA256 do corpo bruto:

```python
esperado = "sha256=" + hmac.new(segredo.encode(), corpo, hashlib.sha256).hexdigest()
hmac.compare_digest(esperado, request.headers["X-IdTrust-Assinatura"])
```

Não há nova tentativa de entrega: o painel mostra o status da última.

## Deploy (Dokploy)

O `docker-compose.prod.yml` sobe Postgres, API e front. Só o front é público: o nginx dele
serve o build e repassa `/api` para a API, então front e API ficam na mesma origem (cookie e
passkey dependem disso).

No Dokploy, crie uma aplicação **Docker Compose** apontando para este repositório, com o
arquivo `docker-compose.prod.yml`, e configure o domínio no serviço `front`, porta `80`.
As variáveis vão na aba **Environment**:

| Variável             | Obrigatória | Valor                                                                 |
| -------------------- | ----------- | --------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`  | sim         | senha do banco (só letras e números, vai dentro da URL de conexão)    |
| `SECRET_KEY`         | sim         | valor aleatório longo                                                 |
| `CHAVE_CRIPTOGRAFIA` | sim         | chave Fernet; trocá-la torna ilegíveis os dados cifrados já gravados |
| `WEBAUTHN_RP_ID`     | sim         | o domínio, sem `https://` (ex.: `idtrust.exemplo.com.br`)             |
| `WEBAUTHN_ORIGIN`    | sim         | a URL pública (ex.: `https://idtrust.exemplo.com.br`)                 |
| `COOKIE_SECURE`      | não         | `true` (padrão); exige HTTPS                                          |
| `CODIGO_LIVRE_DEMO`  | não         | `true` aceita qualquer código no canal; só para demo                  |
| `SEED_CENARIOS`      | não         | `true` cria os cenários da demo no start, só com o banco vazio        |

Com `SEED_CENARIOS=true`, o primeiro deploy cria as quatro contas e os redeploys não apagam
nada. Para voltar ao estado inicial da demo, rode no container da API
`python -m app.seed --cenarios` (apaga todos os dados).
