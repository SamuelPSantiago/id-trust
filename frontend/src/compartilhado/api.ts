export class ErroApi extends Error {
  readonly status: number;
  readonly codigo: string;
  readonly detalhes?: unknown;

  constructor(status: number, codigo: string, mensagem: string, detalhes?: unknown) {
    super(mensagem);
    this.name = 'ErroApi';
    this.status = status;
    this.codigo = codigo;
    this.detalhes = detalhes;
  }

  get mensagem(): string {
    return this.message;
  }
}

const MENSAGEM_FALHA_COMUNICACAO = 'Não foi possível falar com o servidor. Tente de novo.';
const MENSAGEM_ERRO_INESPERADO = 'Algo deu errado. Tente de novo.';

interface CorpoErro {
  erro: { codigo: string; mensagem: string; detalhes?: unknown };
}

function ehCorpoErro(valor: unknown): valor is CorpoErro {
  if (typeof valor !== 'object' || valor === null || !('erro' in valor)) return false;
  const erro = valor.erro;
  return (
    typeof erro === 'object' &&
    erro !== null &&
    'codigo' in erro &&
    typeof erro.codigo === 'string' &&
    'mensagem' in erro &&
    typeof erro.mensagem === 'string'
  );
}

async function requisitar<T>(metodo: 'GET' | 'POST', caminho: string, corpo?: unknown): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch('/api' + caminho, {
      method: metodo,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(corpo !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'falha_comunicacao', MENSAGEM_FALHA_COMUNICACAO);
  }

  if (resposta.status === 204) return undefined as T;

  let dados: unknown;
  try {
    dados = JSON.parse(await resposta.text());
  } catch {
    throw new ErroApi(resposta.status, 'falha_comunicacao', MENSAGEM_FALHA_COMUNICACAO);
  }

  if (resposta.ok) return dados as T;

  if (ehCorpoErro(dados)) {
    const { codigo, mensagem, detalhes } = dados.erro;
    throw new ErroApi(resposta.status, codigo, mensagem, detalhes);
  }
  throw new ErroApi(resposta.status, 'erro_inesperado', MENSAGEM_ERRO_INESPERADO);
}

export const api = {
  get: <T>(caminho: string) => requisitar<T>('GET', caminho),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>('POST', caminho, corpo),
};

export function mensagemDoErro(erro: unknown): string {
  return erro instanceof ErroApi ? erro.mensagem : MENSAGEM_ERRO_INESPERADO;
}
