import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router';
import {
  IconeAlerta,
  IconeAprovado,
  IconeBanco,
  IconeCarteira,
  IconeCelular,
  IconeCirculo,
  IconeDigital,
  IconeEmpresa,
  IconeEscudo,
  IconeRosto,
  IconeSetaDireita,
  IconeSocios,
  IconeTrilha,
} from './icones/IconesLinha';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { cn } from './ui/utils';
import molduraCelular from '../assets/mockups/iphone-frame.webp';
import fotoHero from '../assets/fotos/hero-fornecedor.webp';

// Visual inspirado no glina.tech: paleta barro + carvão, Poppins leve, rótulos em caixa-alta e seções alternando claro/escuro.

// shortcut: e-mail de contato provisório; defina VITE_EMAIL_CONTATO quando houver o endereço real.
const EMAIL_CONTATO =
  (import.meta.env.VITE_EMAIL_CONTATO as string | undefined) || 'contato@idtrust.com.br';

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

const EYEBROW = 'glina-serifa mb-5 inline-block text-[#a0805a]';

const NAV = [
  { rotulo: 'How it works', href: '#como-funciona' },
  { rotulo: 'Security', href: '#seguranca' },
  { rotulo: 'Identity', href: '#identidade' },
  { rotulo: 'FAQ', href: '#duvidas' },
];

/** Marca `data-visible` quando o elemento entra na tela, uma vez. */
function useVisivel<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.setAttribute('data-visible', 'true');
          obs.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -60px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return ref;
}

/** Contador que avança a cada `ms` enquanto o elemento está na tela. */
function useTicker<T extends HTMLElement = HTMLDivElement>(ms: number) {
  const ref = useRef<T>(null);
  const [tick, setTick] = useState(0);
  const [ativo, setAtivo] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setAtivo(e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!ativo || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setTick((t) => t + 1), ms);
    return () => clearInterval(id);
  }, [ativo, ms]);
  return [ref, tick] as const;
}

function BotaoPrincipal({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Button
      asChild
      size="lg"
      className={cn('glina-rotulo group ic-trigger h-12 gap-2 rounded-full px-7 shadow-none')}
    >
      <Link to={to}>
        {children}
        <IconeSetaDireita className="size-5" />
      </Link>
    </Button>
  );
}

/* ------------------------------------------------------------------ */

function Navbar() {
  return (
    <nav className="border-border fixed inset-x-0 top-0 z-50 border-b bg-[#f4f2ed]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-6">
        <a href="#" aria-label="ID trust">
          <Logo />
        </a>
        <div className="ml-auto hidden items-center gap-7 lg:flex">
          {NAV.map(({ rotulo, href }) => (
            <a
              key={href}
              href={href}
              className="glina-rotulo text-foreground transition-colors hover:text-[#a0805a]"
            >
              {rotulo}
            </a>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 lg:ml-0">
          <Link
            to="/oficial"
            className="glina-rotulo text-foreground px-2 transition-colors hover:text-[#a0805a]"
          >
            Is it official?
          </Link>
          <Link
            to="/entrar"
            className="glina-rotulo text-foreground px-2 transition-colors hover:text-[#a0805a] max-sm:hidden"
          >
            Sign in
          </Link>
          <Button asChild className="glina-rotulo h-10 rounded-full px-5 shadow-none">
            <Link to="/cadastro">Create identity</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */

function Hero() {
  return (
    <section className="relative flex min-h-[min(88vh,860px)] items-end overflow-hidden bg-[#2c2924]">
      {/* Foto em duotone (cinza + barro), como no original; o véu escurece o topo e o rodapé */}
      <img
        src={fotoHero}
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full [filter:grayscale(1)_contrast(1.06)_brightness(0.6)] object-cover [object-position:center_70%]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#c9a48a] mix-blend-multiply" />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,26,22,.82)_0%,rgba(30,26,22,.68)_38%,rgba(30,26,22,.94)_100%)]"
      />

      <div className="relative mx-auto w-full max-w-[1240px] px-[clamp(22px,5vw,40px)] pt-[clamp(104px,17vw,150px)] pb-[clamp(56px,8vw,76px)]">
        <h1 className="glina-subir mt-7 max-w-[18ch] text-[clamp(39px,4.5vw,64px)] leading-[1.1] font-normal tracking-[-0.032em] text-balance text-[#f2efe7] [animation-delay:.45s]">
          Supplier identity, verified once.
        </h1>
        <p className="glina-subir mt-[30px] max-w-[50ch] text-lg leading-[1.66] font-normal text-pretty text-[#f2efe7]/90 [animation-delay:.75s]">
          Company, partner and account checked at the source, so you only pay who they say they are.
        </p>
        <p className="glina-subir mt-11 max-w-[60ch] border-t border-[#f2efe7]/20 pt-6 font-[Newsreader,Georgia,serif] text-[13px] leading-[1.75] tracking-[0.18em] text-[#f2efe7]/65 uppercase [animation-delay:1s]">
          For suppliers, buyers and finance.
        </p>
      </div>
    </section>
  );
}

const CAMADAS = [
  {
    titulo: 'Company active at the Revenue Service',
    detalhe: 'CNPJ 11.222.333/0001-81',
    Icone: IconeEmpresa,
  },
  { titulo: 'CPF in the partner registry', detalhe: 'ANA SOUZA · ***456789**', Icone: IconeSocios },
  { titulo: 'Liveness check', detalhe: 'Facial biometrics authorized', Icone: IconeRosto },
  {
    titulo: 'Account ownership',
    detalhe: 'Pix key of the company’s own CNPJ',
    Icone: IconeCarteira,
  },
];
/* ------------------------------------------------------------------ */

const PASSOS = [
  {
    titulo: 'Start with the CNPJ',
    texto: 'Enter the CNPJ and your details. We flag existing identities.',
  },
  {
    titulo: 'Confirm the channel',
    texto: 'A one-time code by email or phone proves the contact is yours.',
  },
  {
    titulo: 'Pass the 4 layers',
    texto: 'Revenue status, partner CPF, liveness check and account owner.',
  },
  {
    titulo: 'Reuse across the network',
    texto: 'One identity per CNPJ, accepted by any payer in the network.',
  },
];

function ComoFunciona() {
  const cabeca = useVisivel();
  const grade = useVisivel();
  return (
    <section id="como-funciona" className="scroll-mt-16 bg-white">
      <div className="mx-auto max-w-[1240px] px-[clamp(22px,5vw,40px)] py-[clamp(64px,9vw,104px)]">
        <div ref={cabeca} className="landing-fade-up">
          <span className="glina-serifa block text-[#a0805a]">How it works</span>
          <h2 className="mt-[22px] max-w-[28ch] text-[clamp(28px,2.8vw,38px)] leading-[1.22] font-normal tracking-[-0.028em] text-balance text-[#241f1b]">
            From CNPJ to active identity, in four steps.
          </h2>
          <p className="mt-7 max-w-[68ch] text-[16.5px] leading-[1.76] text-pretty text-[#6c6a66]">
            Everything is checked at the source, once. The result is a single identity that any
            payer in the network can rely on.
          </p>
        </div>
        <div
          ref={grade}
          className="landing-fade-up mt-[72px] grid border-t border-[#e4dbce] pt-9 sm:grid-cols-2 lg:grid-cols-4"
        >
          {PASSOS.map(({ titulo, texto }) => (
            <div
              key={titulo}
              className="border-[#e4dbce] py-4 sm:px-8 sm:first:pl-0 lg:border-l lg:px-11 lg:first:border-l-0 lg:first:pl-0 lg:last:pr-0"
            >
              <h3 className="mb-2.5 text-[17.5px] leading-[1.38] font-medium tracking-[-0.014em] text-[#a0805a]">
                {titulo}
              </h3>
              <p className="text-[14.5px] leading-[1.74] text-[#6c6a66]">{texto}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const PONTOS = [
  { rotulo: 'Passkey instead of a password', Icone: IconeDigital, tom: '', fundo: 'bg-primary/10' },
  {
    rotulo: 'Authenticator app (TOTP)',
    Icone: IconeCelular,
    tom: 'text-[#a0805a]',
    fundo: 'bg-[#c9a48a]/20',
  },
  {
    rotulo: 'Re-authentication per action',
    Icone: IconeEscudo,
    tom: 'text-[#8a6a44]',
    fundo: 'bg-[#8a6a44]/10',
  },
  { rotulo: 'Audit trail of every event', Icone: IconeTrilha, tom: '', fundo: 'bg-primary/10' },
];

const CODIGO = '482913';
// 0–1 parado, 2–7 digitando, 8–11 conta trocada
const CICLO_SEG = 12;

type Fase = 'digitando' | 'confirmado';

// Símbolos em volta do celular; o da etapa que a tela mostra acende.
const SIMBOLOS: (Simbolo & { fase?: Fase })[] = [
  {
    Icone: IconeEscudo,
    tom: 'text-[#8a6a44]',
    pos: 'left-[2%] top-[8%] sm:left-[4%]',
    grande: true,
    fase: 'confirmado',
  },
  { Icone: IconeDigital, pos: 'right-[3%] top-[4%] sm:right-[4%]' },
  {
    Icone: IconeCelular,
    tom: 'text-[#a0805a]',
    pos: 'right-[1%] top-[36%] sm:right-[2%]',
    grande: true,
    fase: 'digitando',
  },
  { Icone: IconeTrilha, pos: 'left-[2%] top-[38%] max-sm:hidden' },
  {
    Icone: IconeAlerta,
    tom: 'text-[#5e4630]',
    pos: 'left-[2%] top-[66%] sm:left-[4%]',
    grande: true,
  },
];

function Seguranca() {
  const texto = useVisivel();
  const palco = useVisivel();
  return (
    <section id="seguranca" className="scroll-mt-16 bg-[#f4f2ed] py-24">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div ref={texto} className="landing-fade-up">
          <span className={EYEBROW}>Security</span>
          <h2 className="max-w-md text-3xl leading-[1.22] font-normal tracking-[-0.028em] sm:text-4xl">
            Changing the account requires proving who you are.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md leading-relaxed">
            Account-swap fraud starts with a convincing email. Here, every sensitive action asks for
            the passkey or authenticator code on the spot, and the new account must belong to the
            same CNPJ.
          </p>
          <ul className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {PONTOS.map(({ rotulo, Icone, tom, fundo }) => (
              <li
                key={rotulo}
                className="text-foreground/80 ic-trigger flex items-center gap-3 text-[15px]"
              >
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-xl',
                    fundo,
                  )}
                >
                  <Icone className={cn('size-6', tom)} />
                </span>
                {rotulo}
              </li>
            ))}
          </ul>
        </div>
        <div ref={palco} className="landing-fade-up">
          <PalcoSeguranca />
        </div>
      </div>
    </section>
  );
}

/** Moldura de iPhone; a tela renderiza a UI na largura real (`larguraApp`) e reduz para caber. */
function Celular({ children, larguraApp = 375 }: { children: ReactNode; larguraApp?: number }) {
  const telaRef = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
  useEffect(() => {
    const el = telaRef.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setEscala(e.contentRect.width / larguraApp));
    obs.observe(el);
    return () => obs.disconnect();
  }, [larguraApp]);

  return (
    <div className="relative aspect-[743/1577] w-full drop-shadow-[0_30px_40px_rgba(15,23,42,0.2)]">
      {/* Recorte da tela medido na imagem da moldura */}
      <div
        ref={telaRef}
        className="bg-background absolute top-[calc(1.97%-2px)] right-[calc(5.25%-2px)] bottom-[calc(1.97%-2px)] left-[calc(5.25%-2px)] overflow-hidden rounded-[14.3%/6.3%]"
      >
        {escala > 0 && (
          <div
            style={{
              width: larguraApp,
              height: `${100 / escala}%`,
              transform: `scale(${escala})`,
              transformOrigin: 'top left',
            }}
          >
            {children}
          </div>
        )}
      </div>
      <img
        src={molduraCelular}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      />
    </div>
  );
}

function BarraStatus() {
  return (
    <div className="text-foreground flex h-12 shrink-0 items-center justify-between px-9 text-[15px] font-semibold">
      <span>9:41</span>
      <span className="flex items-center gap-1.5" aria-hidden>
        <svg viewBox="0 0 18 12" width="17" height="11" fill="currentColor">
          <rect x="0" y="8" width="3" height="4" rx="1" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
          <rect x="10" y="3" width="3" height="9" rx="1" />
          <rect x="15" y="0" width="3" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 27 13" width="25" height="12" fill="currentColor">
          <rect
            x=".5"
            y=".5"
            width="22"
            height="12"
            rx="3.5"
            fill="none"
            stroke="currentColor"
            opacity=".4"
          />
          <rect x="2" y="2" width="19" height="9" rx="2" />
          <rect x="24" y="4.5" width="2" height="4" rx="1" opacity=".4" />
        </svg>
      </span>
    </div>
  );
}

type Simbolo = {
  Icone: (p: { className?: string }) => ReactNode;
  tom?: string;
  pos: string;
  grande?: boolean;
  aceso?: boolean;
};

/** Fundo em degradê, símbolos flutuando e um celular subindo do rodapé. */
function PalcoCelular({
  ref,
  simbolos,
  children,
}: {
  ref: Ref<HTMLDivElement>;
  simbolos: Simbolo[];
  children: ReactNode;
}) {
  return (
    <div
      ref={ref}
      className="from-primary/10 via-primary/[0.04] relative h-[460px] overflow-hidden rounded-[32px] bg-gradient-to-b to-transparent sm:h-[500px]"
    >
      {simbolos.map(({ Icone, tom, pos, grande, aceso }, i) => (
        <div key={i} className={cn('absolute z-10', pos)}>
          <div className="landing-pop-in" style={delay(300 + i * 90)}>
            <div
              className="landing-float"
              style={{ animationDuration: `${5 + (i % 3)}s`, animationDelay: `${-i * 0.7}s` }}
            >
              <div
                className={cn(
                  'bg-card flex items-center justify-center rounded-2xl shadow-[0_14px_30px_-12px_rgba(15,23,42,0.35)] ring-1 transition-[transform,box-shadow] duration-500',
                  grande ? 'size-12 sm:size-16' : 'size-10 sm:size-12',
                  aceso ? 'ring-primary/25 scale-110 ring-4' : 'ring-border/60',
                )}
              >
                <Icone className={cn(grande ? 'size-8 sm:size-9' : 'size-6 sm:size-7', tom)} />
              </div>
            </div>
          </div>
        </div>
      ))}

      {/* Celular subindo do rodapé, apagado em degradê em vez de cortado */}
      <div className="absolute top-10 left-1/2 w-[270px] -translate-x-1/2 [mask-image:linear-gradient(to_bottom,black_75%,transparent)] sm:w-[290px]">
        <Celular>{children}</Celular>
      </div>
    </div>
  );
}

function PalcoSeguranca() {
  const [ref, tick] = useTicker(450);
  const passo = tick % CICLO_SEG;
  const fase: Fase = passo >= 8 ? 'confirmado' : 'digitando';
  return (
    <PalcoCelular
      ref={ref}
      simbolos={SIMBOLOS.map((s) => ({ ...s, aceso: tick > 0 && s.fase === fase }))}
    >
      <TelaConfirmacao passo={passo} />
    </PalcoCelular>
  );
}

/** A tela de reautenticação para trocar a conta de recebimento. */
function TelaConfirmacao({ passo }: { passo: number }) {
  const digitado = CODIGO.slice(0, Math.max(0, Math.min(6, passo - 1)));
  const digitando = passo >= 1 && passo < 8;
  const confirmado = passo >= 8;

  return (
    <div className="bg-background flex h-full flex-col">
      <BarraStatus />
      <div className="px-6 pt-6">
        <div className="flex justify-center">
          <Logo className="text-2xl" />
        </div>
        <div className="mt-8 text-center">
          <h3 className="text-[26px] leading-tight font-semibold tracking-tight">
            Confirm it’s you
          </h3>
          <p className="text-muted-foreground mt-2 text-sm">
            To change the receiving account, enter the code from your authenticator app.
          </p>
        </div>
        <div className="bg-muted/60 mt-6 flex items-center gap-3 rounded-xl px-4 py-3">
          <IconeBanco className="size-7 shrink-0" />
          <div className="text-left text-sm">
            <p className="font-medium">Banco do Brasil · 1234 / 56789-0</p>
            <p className="text-muted-foreground text-xs">Holder: 11.222.333/0001-81</p>
          </div>
        </div>
        <p className="mt-5 mb-1.5 text-sm font-medium">Authenticator code</p>
        <div
          className={cn(
            'flex h-11 w-full items-center justify-center rounded-xl border font-mono text-lg tracking-[0.3em]',
            digitando && 'border-primary ring-primary/30 ring-2',
            confirmado && 'border-[#8a6a44]',
            !digitado && 'text-muted-foreground/50',
          )}
        >
          {digitado || '000000'}
        </div>
        <div
          className={cn(
            'mt-4 flex h-11 items-center justify-center gap-1.5 rounded-xl text-base font-medium text-white transition-colors',
            confirmado ? 'bg-[#8a6a44]' : 'bg-primary',
          )}
        >
          {confirmado ? (
            <span className="landing-pop inline-flex items-center gap-1.5">
              <IconeAprovado className="size-5" />
              Account changed
            </span>
          ) : (
            'Confirm'
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const GARANTIAS = [
  'Company, partner and account checked at the source',
  'Receiving account always under the company’s own CNPJ',
  'Payer notified if the account changes',
];

// 0 parado, 1–4 uma camada conferida por passo, 5–8 pagamento liberado
const CICLO_ID = 9;

const SIMBOLOS_ID: (Simbolo & { liberado?: boolean })[] = [
  {
    Icone: IconeEscudo,
    tom: 'text-[#8a6a44]',
    pos: 'right-[3%] top-[8%] sm:right-[4%]',
    grande: true,
    liberado: true,
  },
  { Icone: IconeEmpresa, pos: 'left-[3%] top-[4%] sm:left-[4%]' },
  {
    Icone: IconeSocios,
    pos: 'left-[1%] top-[36%] sm:left-[2%]',
    grande: true,
    liberado: false,
  },
  { Icone: IconeCarteira, pos: 'right-[2%] top-[40%] max-sm:hidden' },
  {
    Icone: IconeBanco,
    pos: 'right-[2%] top-[68%] sm:right-[4%]',
    grande: true,
  },
];

function Identidade() {
  const texto = useVisivel();
  const palco = useVisivel();
  return (
    <section id="identidade" className="scroll-mt-16 bg-white py-24">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div ref={texto} className="landing-fade-up lg:order-2">
          <span className={EYEBROW}>Your company identity</span>
          <h2 className="max-w-md text-3xl leading-[1.22] font-normal tracking-[-0.028em] sm:text-4xl">
            Give your payers more confidence.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md leading-relaxed">
            With a verified identity, whoever pays your company sees at once that the CNPJ, the
            representative and the account are real. Less manual checking, less fear of fraud and no
            payment delays.
          </p>
          <ul className="mt-8 space-y-3">
            {GARANTIAS.map((g) => (
              <li key={g} className="text-foreground/80 flex items-center gap-3 text-[15px]">
                <IconeAprovado className="text-[#8a6a44] size-6 shrink-0" />
                {g}
              </li>
            ))}
          </ul>
          <div className="mt-9">
            <BotaoPrincipal to="/cadastro">Create your company identity</BotaoPrincipal>
          </div>
        </div>
        <div ref={palco} className="landing-fade-up lg:order-1">
          <PalcoIdentidade />
        </div>
      </div>
    </section>
  );
}

function PalcoIdentidade() {
  const [ref, tick] = useTicker(700);
  const passo = tick % CICLO_ID;
  const liberado = passo > CAMADAS.length;
  return (
    <PalcoCelular
      ref={ref}
      simbolos={SIMBOLOS_ID.map((s) => ({ ...s, aceso: tick > 0 && s.liberado === liberado }))}
    >
      <TelaFornecedor passo={passo} />
    </PalcoCelular>
  );
}

/** O que o pagador vê ao conferir o fornecedor antes de pagar. */
function TelaFornecedor({ passo }: { passo: number }) {
  const liberado = passo > CAMADAS.length;
  return (
    <div className="bg-background flex h-full flex-col">
      <BarraStatus />
      <div className="px-6 pt-6">
        <div className="flex justify-center">
          <Logo className="text-2xl" />
        </div>
        <h3 className="mt-7 text-center text-[26px] leading-tight font-semibold tracking-tight">
          Verified supplier
        </h3>
        <div className="bg-muted/60 mt-6 flex items-center gap-3 rounded-xl px-4 py-3">
          <IconeEmpresa className="size-7 shrink-0" />
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate text-sm font-medium">METALURGICA HORIZONTE LTDA</p>
            <p className="text-muted-foreground text-xs">CNPJ 11.222.333/0001-81</p>
          </div>
        </div>
        <ul className="mt-3 divide-y">
          {CAMADAS.map(({ titulo, Icone }, i) => (
            <li key={titulo} className="flex items-center gap-3 py-3">
              <Icone className="size-5 shrink-0" />
              <span className="flex-1 text-sm font-medium">{titulo}</span>
              {passo > i ? (
                <IconeAprovado className="text-[#8a6a44] landing-pop size-6 shrink-0" />
              ) : (
                <IconeCirculo className="text-[#aba59a] size-6 shrink-0 animate-pulse" />
              )}
            </li>
          ))}
        </ul>
        <div
          className={cn(
            'mt-3 flex h-11 items-center justify-center gap-1.5 rounded-xl text-base font-medium text-white transition-colors',
            liberado ? 'bg-[#8a6a44]' : 'bg-primary',
          )}
        >
          {liberado ? (
            <span className="landing-pop inline-flex items-center gap-1.5">
              <IconeAprovado className="size-5" />
              Payment released
            </span>
          ) : (
            'Pay R$ 48,250.00'
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const DUVIDAS = [
  {
    t: 'Registration',
    p: 'Do I have to register again for each customer?',
    r: 'No. Each CNPJ has one identity, verified once and accepted by any payer.',
  },
  {
    t: 'Bank account',
    p: 'How do you confirm the account belongs to the company?',
    r: 'We check the holder of the account or Pix key. It must be the company’s own CNPJ.',
  },
  {
    t: 'Account changes',
    p: 'What if someone tries to change the receiving account?',
    r: 'It needs a passkey or authenticator code, and the new account is checked again.',
  },
];

function Duvidas() {
  const foto = useVisivel();
  const lista = useVisivel();
  return (
    <section id="duvidas" className="scroll-mt-16 bg-[#fdfbf8]">
      <div className="mx-auto grid max-w-[1240px] items-center gap-12 px-[clamp(22px,5vw,40px)] py-[clamp(64px,9vw,104px)] lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-20">
        <div
          ref={foto}
          className="landing-fade-up relative h-[clamp(360px,52vw,640px)] lg:h-auto lg:self-stretch overflow-hidden rounded-[18px] bg-[#2c2924]"
        >
          <img
            src={fotoHero}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full [filter:grayscale(1)_contrast(1.08)_brightness(0.78)] object-cover [object-position:72%_60%]"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-[#c9a48a] mix-blend-multiply" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(30,26,22,.35)_0%,rgba(30,26,22,.1)_45%,rgba(30,26,22,.55)_100%)]"
          />
        </div>
        <div ref={lista} className="landing-fade-up">
          <span className="glina-serifa block text-[#a0805a]">FAQ</span>
          <h2 className="mt-[22px] max-w-[26ch] text-[clamp(28px,2.8vw,38px)] leading-[1.22] font-normal tracking-[-0.028em] text-balance text-[#241f1b]">
            Questions suppliers and payers ask first.
          </h2>
          <div className="mt-9">
            {DUVIDAS.map(({ t, p, r }, i) => (
              <div key={p} className="border-t border-[#e4dbce] py-7">
                <span className="glina-serifa block text-[#a0805a]">
                  {String(i + 1).padStart(2, '0')} · {t}
                </span>
                <h3 className="mt-5 max-w-[34ch] text-[clamp(18px,1.5vw,20px)] leading-[1.5] font-normal tracking-normal text-pretty text-[#241f1b]">
                  {p}
                </h3>
                <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.74] text-[#6c6a66]">{r}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#e4dbce] pt-7">
            <BotaoPrincipal to="/cadastro">Get started</BotaoPrincipal>
            <a
              href={`mailto:${EMAIL_CONTATO}`}
              className="glina-rotulo text-foreground transition-colors hover:text-[#a0805a]"
            >
              Still unsure? Talk to us
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Chamada() {
  const ref = useVisivel();
  return (
    <section className="bg-[#c9a48a] py-28">
      <div ref={ref} className="landing-fade-up mx-auto max-w-3xl px-6 text-center">
        <span className="glina-serifa mb-5 inline-block text-[#2c2924]/70">Start today</span>
        <h2 className="mb-6 text-3xl leading-[1.15] font-normal tracking-[-0.028em] text-[#241f1b] sm:text-4xl">
          Pay suppliers without fear of fraud.
        </h2>
        <p className="mx-auto mb-9 max-w-xl leading-relaxed font-light text-[#2c2924]/80">
          Create your company’s verified identity in minutes and use it with all your customers.
        </p>
        <BotaoPrincipal to="/cadastro">Create your company identity</BotaoPrincipal>
      </div>
    </section>
  );
}

function Rodape() {
  const titulo = 'glina-serifa-sm block text-[#aba59a]';
  const link = 'text-[13px] leading-none text-[#eae6dc] transition-colors hover:text-[#c9a48a]';
  return (
    <footer className="bg-[#2c2924]">
      <div className="mx-auto max-w-[1240px] px-[clamp(22px,5vw,40px)] pt-[clamp(52px,8vw,72px)] pb-[clamp(28px,5vw,40px)]">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <Logo className="text-xl text-[#f2efe7]" />
            <p className="mt-[18px] max-w-[30ch] text-sm leading-[1.68] text-[#aba59a]">
              Verified supplier identity.
            </p>
          </div>
          <nav className="flex flex-col gap-3">
            <span className={cn(titulo, 'mb-1.5')}>Site</span>
            {NAV.map(({ rotulo, href }) => (
              <a key={href} href={href} className={link}>
                {rotulo}
              </a>
            ))}
          </nav>
          <div className="flex flex-col gap-3">
            <span className={cn(titulo, 'mb-1.5')}>Contact</span>
            <a href={`mailto:${EMAIL_CONTATO}`} className={link}>
              {EMAIL_CONTATO}
            </a>
            <Link to="/entrar" className={link}>
              Sign in
            </Link>
            <Link to="/cadastro" className={link}>
              Create identity
            </Link>
          </div>
        </div>
        <p className="mt-14 border-t border-[#aba59a]/20 pt-6 text-xs leading-[1.76] text-[#aba59a]">
          © {new Date().getFullYear()} ID trust. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function PaginaInicial() {
  return (
    <div lang="en" className="overflow-x-clip">
      <Navbar />
      <main>
        <Hero />
        <ComoFunciona />
        <Seguranca />
        <Identidade />
        <Duvidas />
        <Chamada />
      </main>
      <Rodape />
    </div>
  );
}
