# Relatório do laboratório de segurança

**Sistema testado:** a própria cópia do ID Trust (FastAPI + React + Postgres), rodando
localmente com dados fictícios do seed (`uv run python -m app.seed --cenarios`). Nenhum
sistema da Glina, de outros times ou de terceiros foi testado.

**Versão:** branch `hacklab-glina`, commit `7558b18`, antes das correções.

**Como foi feito:** revisão do código rota a rota, com foco nas portas clássicas
(injeção, scripts, senhas e sessões, segredos no código, falta de limite e sobrecarga).
Cada correção tem um teste automatizado que repete o ataque e prova que a porta fechou.
**Nenhuma falha foi deixada de propósito.**

## Falhas encontradas, por gravidade

| # | Gravidade | Falha | Situação |
|---|---|---|---|
| 1 | Alta | Ocupação de CNPJ sem login | Encontrada; limite por IP reduz o abuso em massa |
| 2 | Alta | Painel devolve a chave de API e os segredos de webhook sem reautenticação | Encontrada, correção proposta |
| 3 | Média | Logout não invalida o cookie de sessão | Encontrada, correção proposta |
| 4 | Média | Reenvio ilimitado do código de confirmação | **Corrigida + teste** |
| 5 | Média | Quem foi reprovado na verificação consulta contas de fornecedores | **Corrigida + teste** |
| 6 | Média | Segredo de exemplo aceito em produção e atalho de demo ligado no exemplo | **Corrigida + teste** |
| 7 | Baixa | Qualquer um trava o login TOTP de outra empresa / força bruta | **Mitigada + teste** (limite por IP) |
| 8 | Baixa | Semente TOTP da demo fixa e sem cabeçalhos contra clickjacking | Encontrada |
| 9 | — | Falta de limite de requisições (negação de serviço) nas rotas públicas | **Corrigida + teste** |

Os testes ficam em `backend/tests/test_laboratorio.py` e `backend/tests/test_oficial.py`.

### 1. Ocupação de CNPJ sem login (alta)
- **Onde:** `POST /api/identidades` (`identidade/servico.py`, `iniciar_identidade`).
- **O que um invasor faz:** abre o cadastro do CNPJ de qualquer empresa com um e-mail dele.
  A empresa real passa a receber "este CNPJ já tem identidade" para sempre.
- **Defesa aplicada:** limite de 10 cadastros por minuto por IP, que barra a ocupação em massa.
- **Correção completa proposta:** um cadastro que não passou pelo QSA não deve reservar o
  CNPJ. Quem prova ser sócio no QSA substitui o cadastro pendente.

### 2. Chave de API legível sem reautenticação (alta)
- **Onde:** `GET /api/integracoes`.
- **O que um invasor faz:** com uma sessão roubada, lê a chave de API e os segredos de
  webhook em texto puro. Isso anula a exigência de reautenticar para gerar a chave.
- **Correção proposta:** mostrar a chave uma única vez, na criação, e depois só o prefixo.
  Fica para depois do hackathon porque muda a tela de Integrações.

### 3. Logout não invalida o cookie (média)
- **Onde:** `SessionMiddleware`, cuja sessão fica inteira dentro do cookie assinado.
- **O que um invasor faz:** um cookie copiado continua válido por até 8 h depois do logout.
- **Correção proposta:** uma versão de sessão por representante, que o logout incrementa.
  Exige migração.

### 4. Reenvio ilimitado do código (média) — corrigida
- **Onde:** `POST /api/identidades/{id}/canal/codigo` e `canal/servico.py:enviar_codigo`.
- **O que um invasor fazia:** cada reenvio dava 5 chutes novos no código de 6 dígitos
  (tentativas ilimitadas na prática) e permitia disparar e-mails em massa.
- **Correção:** no máximo 3 envios por janela de 10 minutos. Depois disso a resposta é
  429 `reenvios_esgotados`.
- **Teste:** `test_falha_4_reenvio_de_codigo_tem_limite`.

### 5. Consulta de contas por quem não foi verificado (média) — corrigida
- **Onde:** `validacao-lote`, `validacao-boleto` e `validacao-conta`.
- **O que um invasor fazia:** a sessão abre antes do QSA. Quem foi reprovado mandava até
  1.000 linhas por pedido e descobria se a chave Pix ou a conta de um fornecedor "confere",
  sem nada na trilha de auditoria.
- **Correção:** as três rotas exigem identidade `ativa` (409 `identidade_nao_ativa`).
- **Testes:** `test_falha_5_quem_nao_passou_na_verificacao_nao_consulta_contas` e
  `test_falha_5_quem_esta_ativo_continua_consultando`.

### 6. Segredo fraco e atalho de demo no exemplo (média) — corrigida
- **Onde:** `core/config.py`, `backend/.env.exemplo` e o CI.
- **O que um invasor fazia:** quem publicava copiando o exemplo ficava com um
  `SECRET_KEY` público. Isso permitia forjar o cookie de sessão de qualquer representante.
  O exemplo também ligava `CODIGO_LIVRE_DEMO`, e qualquer código de 6 dígitos passava.
- **Correção:** a API não sobe com `SECRET_KEY` de menos de 32 caracteres ou com o valor do
  exemplo. O exemplo traz `CODIGO_LIVRE_DEMO=false`.
- **Teste:** `test_falha_6_secret_key_fraca_impede_a_subida`.

### 7. Bloqueio e força bruta no login (baixa) — mitigada
- **Onde:** `/api/autenticacao/login/*`.
- **O que um invasor fazia:** CNPJ é público, então 5 códigos errados travavam o login de
  qualquer empresa por 15 minutos, e dava para repetir sem fim.
- **Correção:** 10 tentativas por minuto por IP, somadas ao bloqueio por conta que já existia.
- **Teste:** `test_falha_7_login_por_ip_tem_limite`.

### 8. Semente TOTP da demo e cabeçalhos (baixa)
- A semente TOTP dos cenários da demo é fixa e aparece no README. Ela não deve ser usada
  com `SEED_CENARIOS=true` num ambiente público.
- O nginx não envia `X-Frame-Options` nem CSP.

### 9. Sobrecarga e negação de serviço — corrigida
- **Onde:** não havia nenhum limite de requisições no sistema.
- **Correção:** `app/core/limite.py`, com janela deslizante por IP e rota. Fica em 30 por
  minuto nas rotas públicas `/api/oficial/*` e em 10 por minuto no login e no cadastro.
  Também foram limitados os tamanhos de entrada: 500 caracteres no verificador e 10 KB de
  calldata. Cada estouro gera um log `INCIDENTE limite excedido rota=… ip=…`, que é o
  gatilho do alerta de incidente.
- **Testes:** `test_limite_de_requisicoes_segura_sobrecarga` e o da falha 7.
- **Limitação:** o contador fica na memória do processo. Com mais de uma instância, ele
  precisa ir para o Redis. Atrás do nginx, a API confia no `X-Forwarded-For`
  (`FORWARDED_ALLOW_IPS=*`), porque a porta dela não é publicada.

## O que já estava protegido
- **SQL:** todo acesso ao banco passa pelo ORM com parâmetros, então não há injeção.
- **Frontend:** não usa `dangerouslySetInnerHTML`, `innerHTML` nem `eval`, então não há XSS.
- **Sessão:** limpa no login (contra fixação), com cookie `HttpOnly`, `SameSite=Lax` e `Secure`.
- **Segredos comparados:** `hmac.compare_digest`.
- **Webhook:** bloqueia SSRF para IP interno, tanto ao salvar quanto a cada envio.
- **TOTP e códigos de canal:** já tinham limite de tentativas por conta.
- **Repositório:** nenhum `.env` real versionado.

## Como rodar
```bash
cd backend
uv run pytest tests/test_laboratorio.py tests/test_oficial.py -v
```
