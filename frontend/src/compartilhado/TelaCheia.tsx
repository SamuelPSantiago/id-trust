import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from './Logo';
import { Vitrine } from './Vitrine';

// Estilo dos campos e do botão principal das telas de acesso do mypockt.
export const CAMPO_TELA_CHEIA = 'h-11 rounded-xl';
export const BOTAO_TELA_CHEIA = 'h-11 w-full rounded-xl text-base';
export const LINK_TELA_CHEIA =
  'text-primary hover:text-primary-hover font-medium underline underline-offset-4';

const escalonar = (i: number): CSSProperties => ({ animationDelay: `${0.07 * i}s` });

interface Props {
  titulo: string;
  subtitulo: ReactNode;
  rodape?: ReactNode;
  children: ReactNode;
}

// Formulário à esquerda e vitrine à direita, sem o cabeçalho do portal.
export function TelaCheia({ titulo, subtitulo, rodape, children }: Props) {
  return (
    <div className="bg-background grid min-h-screen lg:grid-cols-2">
      <main className="vt-painel flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[480px]">
          <div className="vt-anim vt-fade-up flex justify-center" style={escalonar(0)}>
            <Link to="/" aria-label="Voltar ao início">
              <Logo className="text-2xl" />
            </Link>
          </div>
          <div className="mt-10 text-center">
            <h1
              className="vt-anim vt-fade-up text-[32px] leading-tight font-semibold tracking-tight"
              style={escalonar(1)}
            >
              {titulo}
            </h1>
            <p
              className="vt-anim vt-fade-up text-muted-foreground mt-2 text-base"
              style={escalonar(2)}
            >
              {subtitulo}
            </p>
          </div>
          <div className="vt-anim vt-fade-up mt-10" style={escalonar(3)}>
            {children}
          </div>
          {rodape && (
            <p
              className="vt-anim vt-fade-up text-foreground/80 mt-6 text-center text-[15px]"
              style={escalonar(4)}
            >
              {rodape}
            </p>
          )}
        </div>
      </main>
      <Vitrine />
    </div>
  );
}
