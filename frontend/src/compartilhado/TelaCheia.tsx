import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from './Logo';

// Campos e botão principal das telas de acesso.
export const CAMPO_TELA_CHEIA = 'h-11';
export const BOTAO_TELA_CHEIA = 'h-11 w-full';
export const LINK_TELA_CHEIA =
  'text-primary hover:text-primary-hover font-medium underline underline-offset-4';

const escalonar = (i: number): CSSProperties => ({ animationDelay: `${0.12 * i}s` });

interface Props {
  titulo: string;
  subtitulo: ReactNode;
  rodape?: ReactNode;
  /** Foto do painel direito; cada tela tem a sua, sempre em duotone. */
  foto: string;
  /** object-position da foto, para enquadrar o rosto no painel estreito. */
  enquadramento?: string;
  /** Texto sobre a foto: rótulo em serifa, frase principal e linha de apoio. */
  painel: { rotulo: string; frase: string; apoio: string };
  children: ReactNode;
}

// Formulário à esquerda e, à direita, uma foto em duotone no tratamento do hero da landing (padrão glina).
export function TelaCheia({
  titulo,
  subtitulo,
  rodape,
  foto,
  enquadramento = 'center',
  painel,
  children,
}: Props) {
  return (
    <div className="bg-background grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <main className="flex flex-col px-[clamp(24px,6vw,72px)] py-10">
        <Link to="/" aria-label="Voltar ao início" className="glina-subir w-fit">
          <Logo className="text-xl" />
        </Link>
        <div className="my-auto w-full max-w-[440px] py-14">
          <p className="glina-serifa glina-subir text-[#a0805a]" style={escalonar(1)}>
            Portal da empresa
          </p>
          <h1
            className="glina-subir mt-3 text-[clamp(24px,2.2vw,30px)] leading-[1.15] font-normal tracking-[-0.028em] text-balance"
            style={escalonar(2)}
          >
            {titulo}
          </h1>
          <p
            className="glina-subir text-muted-foreground mt-4 text-[16.5px] leading-relaxed"
            style={escalonar(3)}
          >
            {subtitulo}
          </p>
          <div className="glina-subir border-border mt-10 border-t pt-10" style={escalonar(4)}>
            {children}
          </div>
          {rodape && (
            <p className="glina-subir text-foreground/80 mt-8 text-[15px]" style={escalonar(5)}>
              {rodape}
            </p>
          )}
        </div>
      </main>

      <aside className="relative hidden overflow-hidden bg-[#2c2924] lg:block">
        <img
          src={foto}
          alt=""
          style={{ objectPosition: enquadramento }}
          className="absolute inset-0 h-full w-full [filter:grayscale(1)_contrast(1.06)_brightness(0.6)] object-cover"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-[#c9a48a] mix-blend-multiply" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,26,22,.55)_0%,rgba(30,26,22,.5)_45%,rgba(30,26,22,.94)_100%)]"
        />
        <div className="glina-claro absolute inset-x-0 bottom-0 px-[clamp(32px,5vw,64px)] pb-14">
          <p className="glina-serifa text-[#c9a48a]">{painel.rotulo}</p>
          <p className="mt-6 max-w-[18ch] text-[clamp(30px,3vw,44px)] leading-[1.12] font-normal tracking-[-0.03em] text-balance">
            {painel.frase}
          </p>
          <p className="mt-10 max-w-[52ch] border-t border-[#f2efe7]/20 pt-6 font-[Newsreader,Georgia,serif] text-[13px] leading-[1.75] tracking-[0.18em] text-[#f2efe7]/65 uppercase">
            {painel.apoio}
          </p>
        </div>
      </aside>
    </div>
  );
}
