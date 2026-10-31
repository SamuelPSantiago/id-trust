# id-trust

## Frontend

React + Vite + TypeScript, em `frontend/`.

### Pré-requisito

- Node 20.19 ou mais novo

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

| Script                 | O que faz                                        |
| ---------------------- | ------------------------------------------------ |
| `npm run lint`         | ESLint                                           |
| `npm run typecheck`    | Checagem de tipos do TypeScript                  |
| `npm run format`       | Formata o código com Prettier                    |
| `npm run format:check` | Confere a formatação sem alterar arquivos        |
| `npm run build`        | Checa os tipos e gera o build de produção em `dist/` |
