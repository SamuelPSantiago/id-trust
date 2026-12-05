# Desafio 10: "Não caia no golpe nem deixe invadir"

O ID Trust já verificava identidade (CNPJ, QSA, prova de vida e titularidade da conta). Para
o desafio 10, acrescentamos os dois lados do golpe por canal falso:

- **A empresa verificada cadastra os canais oficiais dela** (sites, perfis @, carteiras e
  comunicados) na página **Canais oficiais** do painel. Cada canal fica ligado ao nome e ao
  CNPJ verificados e é gravado na blockchain.
- **Quem recebe uma mensagem confere em 10 segundos** na tela **Validar**, uma aba por tipo:
  Link, Perfil @, Carteira, Comunicado e Antes de assinar (tradução de transação Web3).

Também abrimos o próprio sistema como laboratório de segurança.

**Quem checa também é checado.** Cadastrar e verificar só funcionam para quem está logado
com identidade ativa, ou seja, aprovada nas 4 camadas. Cada consulta vem de alguém
verificado, e quem quer se proteger entra na base de público verificado. Só o registro
assinado (`GET /api/oficial/registro`) é público, porque é a prova que qualquer pessoa
confere.

## Requisitos e entregas

| Requisito da Glina | Onde está |
|---|---|
| Verificação de identidade | Fluxo de cadastro existente (`/cadastro`) |
| Prevenção de falsificação de identidade | QSA, prova de vida e titularidade (existente) |
| Validação de dados financeiros | Painel "Validar" (boleto, conta e planilha) |
| Cadastro de canais oficiais pela empresa | Página **Canais oficiais**: ver, adicionar, editar e remover. Toda mudança pede reautenticação (passkey ou código do app) |
| Verificação em 10 segundos | Tela **Validar**: colar e receber a resposta, com o nome e o CNPJ da empresa dona |
| Verificação de links | Aba **Link**: domínio parecido, homógrafo, `@` no endereço, encurtador, IP e http |
| Verificação de perfis | Aba **Perfil @**: perfil oficial, nome da marca em perfil alheio e letras trocadas |
| Verificação de comunicados oficiais | Aba **Comunicado**: código `IDT-XXXX-XXXX`, gerado pelo sistema quando a empresa cadastra o comunicado |
| Verificação de carteiras blockchain | Aba **Carteira**: carteira oficial e golpe de endereço envenenado |
| Registro com assinatura verificável | `GET /api/oficial/registro`, assinado pela carteira oficial (EIP-191), mais o contrato `RegistroOficial` na Sepolia |
| Decodificação de transações Web3 | Aba **Antes de assinar**: `approve`, `increaseAllowance`, `transfer`, `transferFrom` e `setApprovalForAll`, por hash da Sepolia ou por calldata |
| Classificação de risco com a Lina | baixo / atenção / perigo, com motivo e resumo em português |
| Casos legítimos e maliciosos, com falsos positivos | Aba **Laboratório** do painel (`/painel/laboratorio`) e `GET /api/oficial/avaliacao`: 22 casos, 0 falsos positivos e 0 falsos negativos |
| Protocolo de resposta em 30 minutos | [protocolo-30-minutos.md](protocolo-30-minutos.md) |
| Correção de vulnerabilidades com testes | `backend/tests/test_laboratorio.py`, `test_oficial.py` e `test_canais.py` |
| Limite de requisições e alerta de incidente | `app/core/limite.py`, com log `INCIDENTE` |

## Na Sepolia

- **Contrato `RegistroOficial`:** [`0xcC0D3e229337dB795956E674f3d41f8b55A413CD`](https://sepolia.etherscan.io/address/0xcC0D3e229337dB795956E674f3d41f8b55A413CD)
- **Carteira oficial (dona do contrato e assinante do registro):** [`0x7C0344923480698a0628FBe90d5749345D2c63b3`](https://sepolia.etherscan.io/address/0x7C0344923480698a0628FBe90d5749345D2c63b3)
- **Canais da própria ID Trust:** o site `idtrust.kaibeapp.com`, o perfil `linkedin:idtrust`,
  3 carteiras, 1 contrato e 3 comunicados, só como hashes. O domínio
  [foi gravado depois](https://sepolia.etherscan.io/tx/0x91973ad584bec0b34c2bbba136233efb6201573cdc4749d6c3053431b18e71ad),
  e os de teste da primeira publicação (`idtrust.com.br` e um Instagram) foram revogados
  ([1](https://sepolia.etherscan.io/tx/0xf02a079ffb1973b8b92a7ba49eca3bbee7101708356b0f69fa3dd4bc6aab99bd),
  [2](https://sepolia.etherscan.io/tx/0x4cd5226dd506890e9e8d10d74ea730d124199b6554c1e0a55191bddb5259a66d)).
  Transações da publicação:
  [domínios](https://sepolia.etherscan.io/tx/0xd26f107346988af233ba54d9a96387f958d50ff865c1b30bc8d93ea058f87b7f) ·
  [carteiras](https://sepolia.etherscan.io/tx/0xebf4dc224dc5b27f8422c50a5988884808152444038c13155bf9b319248d1be3) ·
  [contratos](https://sepolia.etherscan.io/tx/0x7c1328ce5f19f0548c22e0d7ad036f3bdfdf36e002a3750c747a358e82fb4a8d) ·
  [comunicados](https://sepolia.etherscan.io/tx/0x490c7131c6cb35b7e26b38edbb52c2144bdd1911cf5e8b680da232b75b58d306) ·
  [perfis](https://sepolia.etherscan.io/tx/0xae18978ea356144b2ae9fd0ae0e294bf0c63a06241d1a5a6f2e2006fb0d2f50a)
- **Canais das empresas:** o backend grava cada um quando a empresa cadastra, e revoga quando
  ela edita ou remove. O link da transação aparece ao lado do canal no painel.

## Como a parte Web3 funciona

```
Canais oficiais (painel) ──► banco ──┐
registro.json (ID Trust) ────────────┼──► backend assina (EIP-191) ──► GET /api/oficial/registro
                                     │
                                     └──► registrar(id) / revogar(id) ──► RegistroOficial (Sepolia)
                                                                              ▲
Validar ── verificar ── eth_call consultar(id) ───────────────────────────────┘
```

- **Nenhum dado pessoal vai para a blockchain.** O contrato guarda só hashes do tipo
  `keccak256("tipo:valor")`, por exemplo `keccak256("perfil:instagram:empresa")`, com a
  situação ativo ou revogado.
- **Só a carteira oficial escreve no contrato.** A empresa não precisa de carteira nem de
  ETH: o backend grava por ela, depois da reautenticação. Os testes em
  `contratos/test/RegistroOficial.test.js` provam que um golpista não consegue registrar nem
  revogar.
- **A mesma carteira assina o registro off-chain.** Qualquer pessoa recupera o assinante e
  compara com o dono do contrato no Etherscan.
- **Um canal só tem um dono.** Ninguém cadastra um canal que já é de outra empresa ou da ID
  Trust. No caso de domínios, a regra vale também para subdomínios.
- **Canal recém-cadastrado não aparece como revogado.** Enquanto a transação está na fila,
  o verificador responde pelo registro assinado. Só um canal revogado no contrato deixa de
  ser oficial.
- **Sem rede, o verificador continua funcionando.** Ele responde pelo registro assinado e
  avisa que não conseguiu consultar a blockchain.

## Como rodar

```bash
# Backend (com o Postgres no ar)
cd backend && uv sync && uv run alembic upgrade head
uv run pytest tests/test_oficial.py tests/test_canais.py tests/test_laboratorio.py -v

# Contrato
cd contratos && npm install && npm test
```

### Publicar na Sepolia
1. A carteira oficial fica em `backend/.env` (`CHAVE_PRIVADA_SEPOLIA`, fora do git). Para ver o
   endereço e o saldo: `cd contratos && npm run saldo`.
2. Peça ETH de teste numa faucet da Sepolia para esse endereço. Exemplos:
   https://cloud.google.com/application/web3/faucet/ethereum/sepolia ou
   https://sepoliafaucet.com.
3. Rode `npm run publicar:sepolia`. O script publica o contrato, registra os canais da ID Trust
   e imprime o `REGISTRO_CONTRATO=0x…`.
4. Coloque essa linha no `backend/.env` e reinicie a API. A partir daí, cada canal cadastrado
   no painel vai para o contrato, e o Validar mostra "Confirmado no contrato RegistroOficial
   (Sepolia)" com o link do explorador.

## Limitações conhecidas
- **A posse do site ou do perfil não é provada.** A empresa é verificada (CNPJ, QSA, prova de
  vida e conta), mas não provamos que o domínio ou o @ é dela. O próximo passo é pedir um
  registro DNS TXT para sites e um código na bio para perfis.
- As carteiras, o token e os comunicados da ID Trust no `registro.json` são fictícios. Só a
  carteira oficial é real (Sepolia).
- O decodificador cobre as funções mais usadas em golpes de aprovação. `permit` (EIP-2612) e
  `multicall` aparecem como "função desconhecida", com risco atenção ou perigo.
- A gravação na blockchain é feita na hora do cadastro, sem fila. Se a Sepolia estiver fora,
  o canal vale pelo registro assinado, e o painel mostra "gravação pendente".
- O limite de requisições fica na memória do processo. Com várias instâncias, precisa ir
  para o Redis.
- Sem `CHAVE_PRIVADA_SEPOLIA`, a carteira que assina é derivada do `SECRET_KEY`. Isso serve
  só para desenvolvimento e testes.

## Uso de IA
O código, os testes e estes documentos foram escritos com o Claude Code, com revisão do time.
