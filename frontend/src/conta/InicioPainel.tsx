import type { ComponentType } from 'react';
import { Link } from 'react-router';
import {
  IconeEscudo,
  IconeSetaDireita,
  IconeTroca,
  type IconeProps,
} from '../compartilhado/icones/icones';
import { CartaoIdentidade } from './CartaoIdentidade';
import { useCadastroEmAndamento } from './useCadastroIdentidade';
import { useVerificacoes } from './useVerificacaoIdentidade';

const ATALHOS: { para: string; titulo: string; texto: string; Icone: ComponentType<IconeProps> }[] =
  [
    {
      para: '/painel/identidade',
      titulo: 'Verificações e dados',
      texto: 'Confira cada camada aprovada, a fonte e quando foi verificada.',
      Icone: IconeEscudo,
    },
    {
      para: '/painel/integracoes',
      titulo: 'Integrações',
      texto: 'Conecte a sua identidade à API, ao ERP e ao CRM da empresa.',
      Icone: IconeTroca,
    },
  ];

export function InicioPainel() {
  // 1. Hooks
  // O LayoutPainel só renderiza a página com o cadastro ativo já carregado.
  const cadastro = useCadastroEmAndamento().data!;
  const verificacoes = useVerificacoes(cadastro.id).data;
  const aprovadas = verificacoes?.camadas.filter((c) => c.resultado === 'aprovada').length;

  // 4. Render
  return (
    <div className="grid gap-6">
      <h1 className="flex h-9 items-center text-base font-semibold tracking-tight">Início</h1>
      <CartaoIdentidade cadastro={cadastro} ativadaEm={verificacoes?.ativada_em} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Estatistica rotulo="Status" valor="Ativa" classe="text-emerald-700" />
        <Estatistica
          rotulo="Camadas aprovadas"
          valor={verificacoes ? `${aprovadas} de ${verificacoes.camadas.length}` : '…'}
        />
        <Estatistica rotulo="Integrações" valor="0 conectadas" />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {ATALHOS.map(({ para, titulo, texto, Icone }) => (
          <Link
            key={para}
            to={para}
            className="ic-trigger bg-card border-border-subtle hover:bg-sidebar-accent/50 flex items-start gap-4 rounded-2xl border p-5 shadow-xs transition-colors"
          >
            <span className="bg-brand/10 flex size-10 shrink-0 items-center justify-center rounded-xl">
              <Icone className="size-5" />
            </span>
            <span className="grid flex-1 gap-1">
              <span className="font-semibold">{titulo}</span>
              <span className="text-muted-foreground text-sm">{texto}</span>
            </span>
            <IconeSetaDireita className="icone-mono mt-1 size-4 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}

// Mesmo visual do StatCard do mypockt.
function Estatistica({
  rotulo,
  valor,
  classe,
}: {
  rotulo: string;
  valor: string;
  classe?: string;
}) {
  return (
    <div className="bg-card border-border-subtle min-w-0 rounded-2xl border p-4 shadow-xs">
      <p className="text-muted-foreground mb-1 truncate text-xs font-medium">{rotulo}</p>
      <p className={`truncate text-2xl font-bold tabular-nums ${classe ?? 'text-foreground'}`}>
        {valor}
      </p>
    </div>
  );
}
