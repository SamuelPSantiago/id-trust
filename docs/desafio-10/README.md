# Desafio 10: "Não caia no golpe nem deixe invadir"

O ID Trust já verificava identidade (CNPJ, QSA, prova de vida e titularidade da conta). Para
o desafio 10, acrescentamos o lado de quem recebe a mensagem: verificar em 10 segundos se algo é oficial
e entender uma transação antes de assinar. Também abrimos o próprio sistema como
laboratório de segurança.

**Quem checa também é checado.** As verificações ficam no painel e só funcionam para quem
está logado com identidade ativa, ou seja, aprovada nas 4 camadas. Cada consulta vem de
alguém verificado, e quem quer se proteger entra na base de público verificado. Só o
registro assinado (`GET /api/oficial/registro`) é público, porque é a prova que qualquer
pessoa confere.

## Requisitos e entregas

| Requisito da Glina | Onde está |
|---|---|
| Verificação de identidade | Fluxo de cadastro existente (`/cadastro`) |
| Prevenção de falsificação de identidade | QSA, prova de vida e titularidade (existente) |
| Validação de dados financeiros | Painel "Validar" (boleto, conta e planilha) |
| Verificação em 10 segundos | Tela **Validar**, aba **Isto é oficial?**: colar e receber a resposta |
| Verificação de links e comunicados oficiais | Validar, aba Isto é oficial?: domínio parecido, homógrafo, `@`, encurtador, http e código `IDT-XXXX-XXXX` |
| Verificação de carteiras blockchain | Validar, aba Isto é oficial?: carteira oficial e golpe de endereço envenenado |
| Registro com assinatura verificável | `GET /api/oficial/registro`, assinado pela carteira oficial (EIP-191), mais o contrato `RegistroOficial` na Sepolia |
| Decodificação de transações Web3 | Validar, aba "Antes de assinar": `approve`, `increaseAllowance`, `transfer`, `transferFrom` e `setApprovalForAll`, por hash da Sepolia ou por calldata |
| Classificação de risco com a Lina | baixo / atenção / perigo, com motivo e resumo em português |
| Casos legítimos e maliciosos, com falsos positivos | Aba **Laboratório** do painel (`/painel/laboratorio`) e `GET /api/oficial/avaliacao`: 18 casos, 0 falsos positivos e 0 falsos negativos |
| Protocolo de resposta em 30 minutos | [protocolo-30-minutos.md](protocolo-30-minutos.md) |
| Laboratório de segurança | Aba **Laboratório** do painel e [laboratorio.md](laboratorio.md): 9 achados ordenados por gravidade |
| Correção de vulnerabilidades com testes | `backend/tests/test_laboratorio.py` e `test_oficial.py` |
| Limite de requisições e alerta de incidente | `app/core/limite.py`, com log `INCIDENTE` |

## Na Sepolia

- **Contrato `RegistroOficial`:** [`0x1a42BE54B9558A6E8b5E653a28D7538CEe0B52Ff`](https://sepolia.etherscan.io/address/0x1a42BE54B9558A6E8b5E653a28D7538CEe0B52Ff)
- **Carteira oficial (dona do contrato e assinante do registro):** [`0x7C0344923480698a0628FBe90d5749345D2c63b3`](https://sepolia.etherscan.io/address/0x7C0344923480698a0628FBe90d5749345D2c63b3)
- **Registros gravados:** 1 domínio, 3 carteiras, 1 contrato e 3 comunicados, só como hashes. Transações:
  [domínios](https://sepolia.etherscan.io/tx/0x773cf84c1a0def22f20d5e75d3808131d6773b9a98db35984fbfe9c68cefc5a5) ·
  [carteiras](https://sepolia.etherscan.io/tx/0xb7a0317336c50c6ee057d538e529429c135a688d2a2d41f3e4d24a64b689b0dc) ·
  [contratos](https://sepolia.etherscan.io/tx/0xb24ed2cf5f99fc9407c552b3025ef07311aaf2785cf5dac76ad287a3b34dfc5d) ·
  [comunicados](https://sepolia.etherscan.io/tx/0x3eb5f21db02e6111e7b34a868a2d75cdaf80680bec4bb6b384eaf4eca5f1ba8e)

## Como a parte Web3 funciona

```
registro.json ──► backend assina (EIP-191, carteira oficial) ──► GET /api/oficial/registro
      │
      └──► scripts/publicar.js ──► RegistroOficial (Sepolia): keccak256("dominio:idtrust.com.br"), …
                                         ▲
painel ── verificar ── eth_call consultar(id) ─┘   revogar(id) no incidente → "revogado" na hora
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
4. Coloque essa linha no `backend/.env` e reinicie a API. A partir daí, o painel mostra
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
