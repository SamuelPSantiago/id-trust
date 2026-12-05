import type { ReactNode } from 'react';
import linaRosto from '../assets/lina/lina-rosto.webp';
import { cn } from './ui/utils';

// Lina, mascote da Glina: só o rosto, pequeno, ao lado de uma frase de orientação.
// A imagem é decorativa (alt vazio): a orientação está no texto.
export function LinaDica({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3.5', className)}>
      <img
        src={linaRosto}
        alt=""
        className="border-border size-11 shrink-0 rounded-full border bg-[#eae6dc]"
      />
      <p className="text-muted-foreground text-[14.5px] leading-relaxed">{children}</p>
    </div>
  );
}
