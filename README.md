# Id Trust

Identidade verificada de CNPJ para pagamentos B2B: a empresa prova quem é (empresa, QSA, prova
de vida e titularidade da conta) e quem paga confere boleto, conta e chave Pix antes de pagar.

> **Hacklab Glina · Desafio 10:** canais oficiais, verificador de link, perfil, carteira e
> comunicado, decodificador de transações, contrato `RegistroOficial` na Sepolia e laboratório
> de segurança.

## Rodar localmente

Pré-requisitos: Docker, [uv](https://docs.astral.sh/uv/), Python 3.12 e Node 20.19+ ou 22.12+.

### Backend

```bash
cp backend/.env.exemplo backend/.env
docker compose up -d db
cd backend
uv run python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
# cole a chave em CHAVE_CRIPTOGRAFIA no backend/.env
uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py
```

A API responde em `http://localhost:8000/api/saude` e documenta-se em
`http://localhost:8000/api/docs`.

Nova migração, depois de alterar `app/modulos/<nome>/modelos.py`:

```bash
uv run alembic revision --autogenerate -m "cria_<tabela>"
```

### Frontend

```bash
cd frontend && npm install && npm run dev
```

Acesse sempre por `http://localhost:5173`: o `/api` vai por proxy para `localhost:8000`
(mude com `API_PROXY_TARGET`), e a sessão e a passkey dependem de front e API na mesma origem.
Por isso a porta é fixa e o `npm run dev` falha se ela estiver ocupada.

Scripts: `lint`, `typecheck`, `format`, `format:check` e `build` (gera `dist/`).

## Dados da demo

Há um tipo de conta só: a identidade do CNPJ, criada em `/cadastro`, acessada em `/entrar`, com
área logada em `/painel`. Com `PROVEDORES=simulado`, os provedores respondem de forma fixa para
os dados abaixo.

```bash
cd backend
uv run python -m app.seed              # banco vazio, para o cadastro ao vivo
uv run python -m app.seed --cenarios   # cria os quatro cenários pelo fluxo real
```

> **Atenção:** o seed apaga **todos os dados** do banco (menos `alembic_version`).

Com `--cenarios`, as quatro contas entram em `/entrar` com o CNPJ e um app autenticador
cadastrado com o segredo `IDTRUSTDEMOSEED2`.

| Cenário                      | CNPJ             | Razão social                | Representante (CPF)            | QSA                            | Prova de vida | Status do seed   |
| ---------------------------- | ---------------- | --------------------------- | ------------------------------ | ------------------------------ | ------------- | ---------------- |
| 1. Passa em todas as camadas | `11222333000181` | METALURGICA HORIZONTE LTDA  | Ana Souza · `12345678909`      | ANA SOUZA · `***456789**`      | autorizada    | `ativa`          |
| 2. Representante fora do QSA | `22333444000181` | TRANSPORTES VALE VERDE LTDA | Bruno Lima · `98765432100`     | EDUARDO RAMOS · `***222111**`  | autorizada    | `em_revisao`     |
| 3. Prova de vida pendente    | `33444555000181` | EMBALAGENS PONTO CERTO LTDA | Carlos Pereira · `11144477735` | CARLOS PEREIRA · `***444777**` | pendente      | `em_verificacao` |
| 4. Conta de outro titular    | `44555666000181` | GRAFICA AURORA LTDA         | Daniela Costa · `22233344405`  | DANIELA COSTA · `***333444**`  | autorizada    | `em_revisao`     |

Todos os CNPJs estão `ATIVA`. CPF fora da tabela fica com prova de vida `pendente`; CNPJ fora
da tabela não é encontrado.

**Titularidade de contas e chaves Pix** (fora da tabela, não há titular):

| Conta ou chave                                        | Titular                     | Uso na demo                                          |
| ----------------------------------------------------- | --------------------------- | ---------------------------------------------------- |
| Pix `11222333000181`                                  | METALURGICA HORIZONTE LTDA  | Conta inicial do cenário 1                           |
| Pix `ed45202d-14de-4ada-932f-b738064e6595`            | METALURGICA HORIZONTE LTDA  | Conta inicial do cenário 1 no `--cenarios`           |
| Pix `22333444000181`                                  | TRANSPORTES VALE VERDE LTDA | Conta inicial do cenário 2                           |
| Pix `33444555000181`                                  | EMBALAGENS PONTO CERTO LTDA | Conta inicial do cenário 3                           |
| Pix `44555666000181`                                  | GRAFICA AURORA LTDA         | Disponível, fora do roteiro                          |
| Banco `001` · ag. `1234` · conta `56789-0`            | METALURGICA HORIZONTE LTDA  | Troca aplicada (critério 6)                          |
| Banco `341` · ag. `4321` · conta `98765-4`            | COMERCIAL SOMBRA LTDA (`55666777000181`) | Conta inicial do cenário 4 e troca barrada (passo 4, critério 5) |

### Consulta real de CNPJ (opcional)

Com `PROVEDORES=cnpj_real` no `backend/.env`, CNPJs fora da tabela consultam a
[BrasilAPI](https://brasilapi.com.br/docs) (situação e QSA da Receita). Eles não chegam a
`ativa`, porque prova de vida e titularidade continuam simuladas. A meta de 500 ms do RNF1 não
vale nesse modo, e com a BrasilAPI fora a consulta responde 503 `consulta_cnpj_indisponivel`.

## Testes e CI

Os testes usam o banco `idtrust_teste` no mesmo Postgres (via `DATABASE_URL_TESTE`), truncado
antes de cada teste; o `pytest` se recusa a rodar num banco sem o sufixo `_teste`. Ele é criado
com o volume `dados_postgres`; num volume antigo, crie uma vez:

```bash
docker compose exec db createdb -U idtrust idtrust_teste
```

O GitHub Actions (`.github/workflows/ci.yml`) roda a cada push o mesmo que localmente:

```bash
cd backend && uv run ruff check . && uv run ruff format --check . && uv run pytest
cd frontend && npm run lint && npm run typecheck
```

## Integrações

Em **Painel > Integrações**, com a identidade `ativa`, a empresa gera a chave da API e conecta
os webhooks do ERP e do CRM (ambos pedem reautenticação; chave e segredo ficam cifrados no banco
e podem ser copiados do card).

### API

Cabeçalho `Authorization: Bearer idt_…`. Contrato completo em `/api/docs`.

| Endpoint                          | Para quê                                                             |
| --------------------------------- | -------------------------------------------------------------------- |
| `POST /api/v1/validacoes/boleto`  | Lê a linha digitável e confere beneficiário e banco com o fornecedor |
| `POST /api/v1/validacoes/conta`   | Diz se a conta ou chave Pix é a verificada, sem devolvê-la           |
| `GET /api/v1/fornecedores/{cnpj}` | Status da identidade do fornecedor                                   |

```bash
curl -X POST http://localhost:8000/api/v1/validacoes/boleto \
  -H "Authorization: Bearer $CHAVE" -H 'Content-Type: application/json' \
  -d '{"cnpj_fornecedor": "11222333000181", "linha_digitavel": "…", "cnpj_beneficiario": "11222333000181"}'
```

Resultados do boleto: `confere`; `atencao` (banco emissor diferente do da conta verificada);
`diverge` (beneficiário é outro CNPJ, golpe do boleto adulterado); `nao_verificado` (fornecedor
sem identidade ativa); `invalido` (dígito errado ou boleto de arrecadação).

### Webhooks

Cada validação pela API chega por `POST` à URL configurada (só `https` e endereço público), com
corpo `{"evento", "ocorrido_em", "dados"}`. Confira a origem pelo cabeçalho
`X-IdTrust-Assinatura`:

```python
esperado = "sha256=" + hmac.new(segredo.encode(), corpo, hashlib.sha256).hexdigest()
hmac.compare_digest(esperado, request.headers["X-IdTrust-Assinatura"])
```

Não há nova tentativa de entrega; o painel mostra o status da última.

## Deploy (Dokploy)

O `docker-compose.prod.yml` sobe Postgres, API e front. Só o front é público: o nginx serve o
build e repassa `/api` para a API, na mesma origem. No Dokploy, crie uma aplicação **Docker
Compose** com esse arquivo, configure o domínio no serviço `front` (porta `80`) e as variáveis
na aba **Environment**:

| Variável             | Obrigatória | Valor                                                                |
| -------------------- | ----------- | -------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`  | sim         | só letras e números (vai dentro da URL de conexão)                   |
| `SECRET_KEY`         | sim         | valor aleatório longo                                                |
| `CHAVE_CRIPTOGRAFIA` | sim         | chave Fernet; trocá-la torna ilegíveis os dados cifrados já gravados |
| `WEBAUTHN_RP_ID`     | sim         | o domínio, sem `https://`                                            |
| `WEBAUTHN_ORIGIN`    | sim         | a URL pública                                                        |
| `COOKIE_SECURE`      | não         | `true` (padrão); exige HTTPS                                         |
| `CODIGO_LIVRE_DEMO`  | não         | `true` aceita qualquer código no canal; só para demo                 |
| `SEED_CENARIOS`      | não         | `true` cria os cenários no start, só com o banco vazio               |

Para voltar a demo ao estado inicial, rode `python -m app.seed --cenarios` no container da API
(apaga todos os dados).
