# Desafio 10: "Não caia no golpe nem deixe invadir"

O ID Trust já verificava identidade (CNPJ, QSA, prova de vida e titularidade da conta). Para
o desafio 10, acrescentamos o lado do investidor: verificar em 10 segundos se algo é oficial
e entender uma transação antes de assinar. Também abrimos o próprio sistema como
laboratório de segurança.

## Requisitos e entregas

| Requisito da Glina | Onde está |
|---|---|
| Verificação de identidade | Fluxo de cadastro existente (`/cadastro`) |
| Prevenção de falsificação de identidade | QSA, prova de vida e titularidade (existente) |
| Validação de dados financeiros | Painel "Validar" (boleto, conta e planilha) |
| Verificação em 10 segundos | Página pública **`/oficial`**: colar e receber a resposta |
| Verificação de links e comunicados oficiais | `/oficial`: domínio parecido, homógrafo, `@`, encurtador, http e código `IDT-XXXX-XXXX` |
| Verificação de carteiras blockchain | `/oficial`: carteira oficial e golpe de endereço envenenado |
| Registro com assinatura verificável | `GET /api/oficial/registro`, assinado pela carteira oficial (EIP-191), mais o contrato `RegistroOficial` na Sepolia |
| Decodificação de transações Web3 | "Antes de assinar": `approve`, `increaseAllowance`, `transfer`, `transferFrom` e `setApprovalForAll`, por hash da Sepolia ou por calldata |
| Classificação de risco com a Lina | baixo / atenção / perigo, com motivo e resumo em português |
| Casos legítimos e maliciosos, com falsos positivos | Placar ao vivo em `/oficial` e `GET /api/oficial/avaliacao`: 18 casos, 0 falsos positivos e 0 falsos negativos |
| Protocolo de resposta em 30 minutos | [protocolo-30-minutos.md](protocolo-30-minutos.md) |
| Laboratório de segurança | [laboratorio.md](laboratorio.md): 9 achados ordenados por gravidade |
| Correção de vulnerabilidades com testes | `backend/tests/test_laboratorio.py` e `test_oficial.py` |
| Limite de requisições e alerta de incidente | `app/core/limite.py`, com log `INCIDENTE` |

## Como a parte Web3 funciona

```
registro.json ──► backend assina (EIP-191, carteira oficial) ──► GET /api/oficial/registro
      │
      └──► scripts/publicar.js ──► RegistroOficial (Sepolia): keccak256("dominio:idtrust.com.br"), …
                                         ▲
/oficial ── verificar ── eth_call consultar(id) ─┘   revogar(id) no incidente → "revogado" na hora
```

- **Nenhum dado pessoal vai para a blockchain.** O contrato guarda só hashes do tipo
  `keccak256("tipo:valor")`, com um sim ou um não.
- **Só a carteira oficial escreve no contrato.** Os testes em
  `contratos/test/RegistroOficial.test.js` provam que um golpista não consegue registrar nem
  revogar.
- **A mesma carteira assina o registro off-chain.** Qualquer pessoa recupera o assinante e
  compara com o dono do contrato no Etherscan.
- **Sem rede, o verificador continua funcionando.** Ele responde pelo registro assinado e
  avisa que não conseguiu consultar a blockchain.

## Como rodar

```bash
# Backend (com o Postgres no ar)
cd backend && uv sync && uv run pytest tests/test_oficial.py tests/test_laboratorio.py -v

# Contrato
cd contratos && npm install && npm test
```

### Publicar na Sepolia
1. A carteira oficial fica em `backend/.env` (`CHAVE_PRIVADA_SEPOLIA`, fora do git). Para ver o
   endereço e o saldo: `cd contratos && npm run saldo`.
2. Peça ETH de teste numa faucet da Sepolia para esse endereço. Exemplos:
   https://cloud.google.com/application/web3/faucet/ethereum/sepolia ou
   https://sepoliafaucet.com.
3. Rode `npm run publicar:sepolia`. O script publica o contrato, registra os hashes e
   imprime o `REGISTRO_CONTRATO=0x…`.
4. Coloque essa linha no `backend/.env` e reinicie a API. A partir daí, `/oficial` mostra
   "Confirmado no contrato RegistroOficial (Sepolia)" com o link do explorador.

## Limitações conhecidas
- As carteiras, o token e os comunicados do registro são fictícios. Só a carteira oficial é
  real (Sepolia).
- O decodificador cobre as funções mais usadas em golpes de aprovação. `permit` (EIP-2612) e
  `multicall` aparecem como "função desconhecida", com risco atenção ou perigo.
- O limite de requisições fica na memória do processo. Com várias instâncias, precisa ir
  para o Redis.
- Sem `CHAVE_PRIVADA_SEPOLIA`, a carteira que assina é derivada do `SECRET_KEY`. Isso serve
  só para desenvolvimento e testes.

## Uso de IA
O código, os testes e estes documentos foram escritos com o Claude Code, com revisão do time.
