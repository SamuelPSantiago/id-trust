import { useState } from 'react';
import { Link, Navigate } from 'react-router';
import { IconeSetaDireita } from '../compartilhado/icones/IconesLinha';
import { TituloPagina } from '../compartilhado/TituloPagina';
import { Button } from '../compartilhado/ui/button';
import { useDemo } from './useDemo';
// Valores conferidos contra o seed (`seed --cenarios`) e os casos do Laboratório.
const LINHA_BOLETO = '00191.23454 67890.123457 67890.123457 1 17510000150075';
const TOKEN = '0x1d7e0c3b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d';
const APROVACAO_ILIMITADA =
  '0x095ea7b3000000000000000000000000bad0000000000000000000000000000000c0ffee' + 'f'.repeat(64);

interface Exemplo {
  campo: string;
  valor: string;
}

interface Passo {
  titulo: string;
  para: string;
  exemplos: Exemplo[];
  esperado: string;
}

const ROTEIRO: Passo[] = [
  {
    titulo: 'Boleto adulterado',
    para: '/painel/validar?aba=boleto',
    exemplos: [
      { campo: 'CNPJ do fornecedor', valor: '11.222.333/0001-81' },
      { campo: 'Linha digitável', valor: LINHA_BOLETO },
      { campo: 'CNPJ do beneficiário', valor: '55.666.777/0001-81' },
    ],
    esperado:
      'Sem o CNPJ do beneficiário, o boleto confere. Com ele, o resultado é diverge: o boleto foi adulterado.',
  },
  {
    titulo: 'Chave Pix do fornecedor',
    para: '/painel/validar?aba=conta',
    exemplos: [
      { campo: 'CNPJ do fornecedor', valor: '11.222.333/0001-81' },
      { campo: 'Chave Pix', valor: 'ed45202d-14de-4ada-932f-b738064e6595' },
    ],
    esperado: 'Confere: a chave é a que o fornecedor verificou.',
  },
  {
    titulo: 'Link oficial ou falso',
    para: '/painel/validar?aba=link',
    exemplos: [
      { campo: 'Oficial', valor: 'https://idtrust.kaibeapp.com/entrar' },
      { campo: 'Falso', valor: 'https://1dtrust.kaibeapp.com/entrar' },
    ],
    esperado: 'O primeiro aparece como oficial, com a empresa dona. O segundo, como imitação.',
  },
  {
    titulo: 'Comunicado com código',
    para: '/painel/validar?aba=comunicado',
    exemplos: [
      { campo: 'Oficial', valor: 'IDT-9B2N-4T7C' },
      { campo: 'Inventado', valor: 'IDT-0000-0000' },
    ],
    esperado: 'Código cadastrado pela empresa é reconhecido; o inventado, não.',
  },
  {
    titulo: 'Antes de assinar',
    para: '/painel/validar?aba=assinar',
    exemplos: [
      { campo: 'Contrato de destino', valor: TOKEN },
      { campo: 'Dados (calldata)', valor: APROVACAO_ILIMITADA },
    ],
    esperado: 'Risco perigo: é uma aprovação ilimitada para uma carteira desconhecida.',
  },
  {
    titulo: 'Cadastrar um canal oficial',
    para: '/painel/canais',
    exemplos: [{ campo: 'Site', valor: 'https://loja.exemplo.com.br' }],
    esperado:
      'A mudança pede confirmação. Use o código de demonstração que aparece na janela e depois confira o site no Validar.',
  },
  {
    titulo: 'Todos os casos de uma vez',
    para: '/painel/laboratorio',
    exemplos: [],
    esperado: 'O Laboratório roda os casos legítimos e de golpe e mostra o placar de acertos.',
  },
];

function Copiavel({ campo, valor }: Exemplo) {
  // 1. Hooks
  const [copiado, setCopiado] = useState(false);

  // 2. Handlers
  function handleCopiar() {
    void navigator.clipboard.writeText(valor).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  }

  // 4. Render
  return (
    <div className="grid gap-1">
      <span className="text-muted-foreground text-xs">{campo}</span>
      <div className="bg-muted flex min-w-0 items-center gap-1 py-1 pr-1 pl-3">
        <code className="min-w-0 flex-1 truncate font-mono text-xs" title={valor}>
          {valor}
        </code>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-3"
          onClick={handleCopiar}
          aria-label={`Copiar ${campo}`}
        >
          {copiado ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
    </div>
  );
}

// Só no modo de demonstração: fora dele a aba some e a rota volta ao Início.
export function RoteiroPainel() {
  // 1. Hooks
  const demo = useDemo();

  // 3. Guardas
  if (demo.isPending) return null;
  if (!demo.data) return <Navigate to="/painel" replace />;

  // 4. Render
  return (
    <div className="grid gap-8">
      <TituloPagina titulo="Roteiro de teste" />
      <p className="text-muted-foreground max-w-[64ch] text-[14.5px] leading-relaxed">
        Exemplos prontos para conferir cada função. Copie os valores, abra a tela indicada e compare
        com o resultado esperado.
      </p>
      <ol className="grid gap-4 md:grid-cols-2">
        {ROTEIRO.map(({ titulo, para, exemplos, esperado }, i) => (
          <li
            key={titulo}
            className="border-border bg-card grid content-start gap-4 border p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <span className="text-[17px] leading-snug">
                <span className="glina-serifa-sm mr-3 text-[#a0805a]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {titulo}
              </span>
              <Link
                to={para}
                className="group glina-rotulo text-foreground inline-flex items-center gap-2"
              >
                Abrir
                <IconeSetaDireita className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            {exemplos.length > 0 && (
              <div className="grid gap-3">
                {exemplos.map((exemplo) => (
                  <Copiavel key={exemplo.campo} {...exemplo} />
                ))}
              </div>
            )}
            <p className="text-muted-foreground text-sm leading-relaxed">{esperado}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
