import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from './Logo';

interface Props {
  secao?: string;
  children?: ReactNode;
}

export function Cabecalho({ secao, children }: Props) {
  return (
    <header className="bg-background/80 sticky top-0 z-10 border-b backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
        <Link to="/" className="flex items-center">
          <Logo />
        </Link>
        {secao && (
          <>
            <span className="text-muted-foreground">/</span>
            <span className="text-muted-foreground text-sm">{secao}</span>
          </>
        )}
        <nav className="ml-auto flex items-center gap-1">{children}</nav>
      </div>
    </header>
  );
}
