import type { ComponentType } from 'react';
import { Link } from 'react-router';
import {
  IconeEscudo,
  IconeSetaDireita,
  IconeTroca,
  type IconeProps,
} from '../compartilhado/icones/icones';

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
  // 4. Render
  return (
    <div className="grid gap-6">
      <h1 className="flex min-h-9 items-center text-[28px] leading-tight font-normal tracking-[-0.028em]">
        Início
      </h1>
      <div className="grid gap-3 md:grid-cols-2">
        {ATALHOS.map(({ para, titulo, texto, Icone }) => (
          <Link
            key={para}
            to={para}
            className="ic-trigger bg-card border-border hover:bg-sidebar-accent/50 flex items-start gap-4 rounded-2xl border p-5 transition-colors"
          >
            <span className="bg-brand/10 flex size-10 shrink-0 items-center justify-center rounded-xl">
              <Icone className="size-5" />
            </span>
            <span className="grid flex-1 gap-1">
              <span className="font-medium">{titulo}</span>
              <span className="text-muted-foreground text-sm">{texto}</span>
            </span>
            <IconeSetaDireita className="icone-mono mt-1 size-4 shrink-0" />
          </Link>
        ))}
      </div>
    </div>
  );
}
