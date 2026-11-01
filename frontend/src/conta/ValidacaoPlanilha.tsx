import { useState, type ChangeEvent, type DragEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../compartilhado/api';
import { IconeAlerta } from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
import { Card, CardDescription, CardHeader, CardTitle } from '../compartilhado/ui/card';
import { cn } from '../compartilhado/ui/utils';

interface LinhaPlanilha {
  cnpj: string;
  chave_pix?: string;
  banco?: string;
  agencia?: string;
  conta?: string;
}

interface LinhaResultado {
  cnpj: string;
  situacao: 'verificada' | 'nao_verificada' | 'nao_cadastrado' | 'cnpj_invalido';
  razao_social: string | null;
  conta: 'confere' | 'diverge' | null;
}

const COLUNAS = ['cnpj', 'chave_pix', 'banco', 'agencia', 'conta'] as const;
const LIMITE_LINHAS = 1000;
const MODELO =
  'cnpj;chave_pix;banco;agencia;conta\n11.222.333/0001-81;11.222.333/0001-81;;;\n44.555.666/0001-81;;341;4321;98765-4\n';

const SITUACAO: Record<LinhaResultado['situacao'], { rotulo: string; classe: string }> = {
  verificada: { rotulo: 'Verificada', classe: 'bg-emerald-500/10 text-emerald-700' },
  nao_verificada: { rotulo: 'Não verificada', classe: 'bg-amber-500/10 text-amber-700' },
  nao_cadastrado: { rotulo: 'Sem cadastro', classe: 'bg-muted text-muted-foreground' },
  cnpj_invalido: { rotulo: 'CNPJ inválido', classe: 'bg-destructive/10 text-destructive' },
};

const CONTA: Record<NonNullable<LinhaResultado['conta']>, { rotulo: string; classe: string }> = {
  confere: { rotulo: 'Confere', classe: 'text-emerald-700' },
  diverge: { rotulo: 'Não confere', classe: 'text-destructive font-semibold' },
};

function normalizarCabecalho(texto: string): string {
  return texto
    .trim()
    .replace(/^"|"$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/^pix$/, 'chave_pix');
}

// shortcut: CSV simples (sem separador dentro de aspas); trocar por um parser se aparecer planilha assim.
function lerPlanilha(texto: string): LinhaPlanilha[] {
  const linhas = texto
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim());
  if (linhas.length === 0) throw new Error('O arquivo está vazio.');
  const separador = linhas[0].includes(';') ? ';' : ',';
  const cabecalho = linhas[0].split(separador).map(normalizarCabecalho);
  if (!cabecalho.includes('cnpj')) throw new Error('A planilha precisa de uma coluna "cnpj".');

  const dados = linhas.slice(1).map((linha) => {
    const celulas = linha.split(separador).map((c) => c.trim().replace(/^"|"$/g, ''));
    const registro: LinhaPlanilha = { cnpj: '' };
    cabecalho.forEach((coluna, i) => {
      if ((COLUNAS as readonly string[]).includes(coluna) && celulas[i])
        registro[coluna as (typeof COLUNAS)[number]] = celulas[i];
    });
    return registro;
  });
  if (dados.length === 0) throw new Error('A planilha não tem nenhuma linha além do cabeçalho.');
  if (dados.length > LIMITE_LINHAS)
    throw new Error(`Envie no máximo ${LIMITE_LINHAS} linhas por arquivo.`);
  return dados;
}

export function ValidacaoPlanilha() {
  // 1. Hooks
  const [arquivo, setArquivo] = useState<string | null>(null);
  const [erroLeitura, setErroLeitura] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const validar = useMutation({
    mutationFn: (linhas: LinhaPlanilha[]) =>
      api.post<LinhaResultado[]>('/identidades/validacao-lote', { linhas }),
  });

  // 2. Handlers
  async function processar(selecionado: File | undefined) {
    if (!selecionado) return;
    setArquivo(selecionado.name);
    setErroLeitura(null);
    validar.reset();
    try {
      validar.mutate(lerPlanilha(await selecionado.text()));
    } catch (erro) {
      setErroLeitura(erro instanceof Error ? erro.message : 'Não foi possível ler o arquivo.');
    }
  }

  function handleEscolher(evento: ChangeEvent<HTMLInputElement>) {
    void processar(evento.target.files?.[0]);
    evento.target.value = '';
  }

  function handleSoltar(evento: DragEvent<HTMLLabelElement>) {
    evento.preventDefault();
    setArrastando(false);
    void processar(evento.dataTransfer.files[0]);
  }

  const resultado = validar.data;
  const contagem = resultado && {
    verificadas: resultado.filter((r) => r.situacao === 'verificada').length,
    divergentes: resultado.filter((r) => r.conta === 'diverge').length,
  };

  // 4. Render
  return (
    // grid-cols-1 = minmax(0,1fr): sem ele a tabela alarga a coluna e a página estoura no celular.
    <div className="grid grid-cols-1 gap-6">
      <h1 className="flex h-9 items-center text-base font-semibold tracking-tight">
        Validar planilha
      </h1>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Suba a lista dos seus fornecedores</CardTitle>
          <CardDescription>
            Sem integração: envie um CSV com a coluna <code>cnpj</code> e, se quiser conferir a
            conta de pagamento, <code>chave_pix</code> ou <code>banco</code>, <code>agencia</code> e{' '}
            <code>conta</code>. A validação sai na hora, linha a linha.{' '}
            <a
              className="text-primary font-medium underline-offset-4 hover:underline"
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(MODELO)}`}
              download="modelo-validacao.csv"
            >
              Baixar modelo
            </a>
          </CardDescription>
        </CardHeader>
        <div className="px-6 pb-6">
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setArrastando(true);
            }}
            onDragLeave={() => setArrastando(false)}
            onDrop={handleSoltar}
            className={cn(
              'border-border hover:bg-sidebar-accent/50 focus-within:ring-ring flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors focus-within:ring-2',
              arrastando && 'border-primary bg-primary/5',
            )}
          >
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={handleEscolher}
            />
            <span className="font-semibold">
              {validar.isPending ? 'Validando…' : 'Arraste o CSV aqui ou clique para escolher'}
            </span>
            <span className="text-muted-foreground text-sm">
              {arquivo ?? `Separado por ; ou , — até ${LIMITE_LINHAS} linhas`}
            </span>
          </label>
        </div>
      </Card>

      {erroLeitura && (
        <Alert variant="destructive">
          <IconeAlerta />
          <AlertDescription>{erroLeitura}</AlertDescription>
        </Alert>
      )}
      {validar.error && <MensagemErro erro={validar.error} />}

      {resultado && contagem && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resultado</CardTitle>
            <CardDescription>
              {contagem.verificadas} de {resultado.length} com identidade verificada
              {contagem.divergentes > 0 &&
                ` · ${contagem.divergentes} com conta que não confere — não pague antes de checar`}
            </CardDescription>
          </CardHeader>
          <div className="overflow-x-auto px-6 pb-6">
            <table className="w-full text-left text-sm">
              <thead className="text-muted-foreground border-b text-xs">
                <tr>
                  <th className="py-2 pr-4 font-medium">Linha</th>
                  <th className="py-2 pr-4 font-medium">CNPJ</th>
                  <th className="py-2 pr-4 font-medium">Razão social</th>
                  <th className="py-2 pr-4 font-medium">Identidade</th>
                  <th className="py-2 font-medium">Conta</th>
                </tr>
              </thead>
              <tbody>
                {resultado.map((linha, i) => (
                  <tr key={i} className="border-b last:border-0">
                    <td className="text-muted-foreground py-2 pr-4">{i + 2}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{linha.cnpj}</td>
                    <td className="py-2 pr-4">{linha.razao_social ?? '—'}</td>
                    <td className="py-2 pr-4">
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
                          SITUACAO[linha.situacao].classe,
                        )}
                      >
                        {SITUACAO[linha.situacao].rotulo}
                      </span>
                    </td>
                    <td className={cn('py-2', linha.conta && CONTA[linha.conta].classe)}>
                      {linha.conta ? CONTA[linha.conta].rotulo : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
