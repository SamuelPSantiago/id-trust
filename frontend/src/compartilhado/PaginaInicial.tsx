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
  IconeEmail,
  IconeEmpresa,
  IconeEscudo,
  IconeRosto,
  IconeSetaBaixo,
  IconeSetaDireita,
  IconeSocios,
  IconeTrilha,
} from './icones/IconesLinha';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { cn } from './ui/utils';
import './tema-glina.css';
import molduraCelular from '../assets/mockups/iphone-frame.webp';
import fotoContato from '../assets/fotos/contato.webp';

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

function BotaoPrincipal({
  to,
  children,
  claro,
}: {
  to: string;
  children: ReactNode;
  claro?: boolean;
}) {
  return (
    <Button
      asChild
      size="lg"
      className={cn(
        'glina-rotulo group ic-trigger h-12 gap-2 rounded-full px-7 shadow-none',
        claro && 'bg-[#f2efe7] text-[#2c2924] hover:bg-[#c9a48a] hover:text-[#2c2924]',
      )}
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

const TITULO = 'Supplier identity,';

function Hero() {
  const palavras = TITULO.split(' ');
  const destaqueMs = 80 + palavras.length * 55;
  return (
    <section className="glina-claro relative flex min-h-[min(92vh,900px)] items-end overflow-hidden bg-[#2c2924]">
      {/* Fundo: manchas de barro à deriva, no lugar da fotografia do original */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="glina-deriva absolute -top-[10%] -right-[8%] h-[70%] w-[55%] rounded-full bg-[#c9a48a]/25 blur-[120px]" />
        <div className="glina-deriva-lenta absolute bottom-[-20%] left-[-10%] h-[60%] w-[50%] rounded-full bg-[#a0805a]/20 blur-[140px]" />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#2c2924] to-transparent" />
      </div>

      <div className="relative mx-auto w-full max-w-[1240px] px-6 pt-36 pb-20 lg:pb-24">
        <div>
          <p
            className="glina-serifa landing-enter flex items-center gap-4 text-[#c9a48a]"
            style={delay(80)}
          >
            <span className="h-px w-10 bg-[#c9a48a]" />
            Trust for B2B payments
          </p>
          <h1 className="mt-7 max-w-[15ch] text-[clamp(39px,4.5vw,64px)] leading-[1.1] font-normal tracking-[-0.032em] text-[#f2efe7]">
            {palavras.map((p, i) => (
              <span key={i}>
                <span className="landing-enter inline-block" style={delay(160 + i * 55)}>
                  {p}
                </span>{' '}
              </span>
            ))}
            <span
              className="landing-enter relative inline-block whitespace-nowrap text-[#c9a48a]"
              style={delay(destaqueMs + 120)}
            >
              verified once.
            </span>
          </h1>
          <p
            className="landing-enter text-muted-foreground mt-8 max-w-md text-base leading-relaxed font-light sm:text-lg"
            style={delay(550)}
          >
            Company, partner and account checked at the source. Pay only who they say they are.
          </p>
          <div
            className="landing-enter mt-10 flex flex-col gap-3 sm:flex-row sm:items-center"
            style={delay(650)}
          >
            <BotaoPrincipal to="/cadastro" claro>
              Create your company identity
            </BotaoPrincipal>
            <a
              href="#como-funciona"
              className="glina-rotulo group inline-flex h-12 items-center gap-2 px-4 text-[#f2efe7] transition-colors hover:text-[#c9a48a]"
            >
              See how it works
              <IconeSetaBaixo className="size-5" />
            </a>
          </div>
        </div>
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
    texto:
      'The representative enters the CNPJ and their details. If the company already has an identity, we tell you right away.',
    Icone: IconeEmpresa,
  },
  {
    titulo: 'Confirm the channel',
    texto: 'A one-time code arrives by email or phone and proves the contact is yours.',
    Icone: IconeEmail,
  },
  {
    titulo: 'Pass the 4 layers',
    texto:
      'Revenue Service status, CPF in the partner registry, liveness check and ownership of the initial account, each with its own result.',
    Icone: IconeRosto,
  },
  {
    titulo: 'Reuse across the network',
    texto: 'One identity per CNPJ, accepted by any payer. No re-registering for each customer.',
    Icone: IconeBanco,
  },
];

function ComoFunciona() {
  const cabeca = useVisivel();
  const grade = useVisivel();
  return (
    <section id="como-funciona" className="scroll-mt-16 bg-[#f4f2ed] py-24">
      <div className="mx-auto max-w-[1240px] px-6">
        <div ref={cabeca} className="landing-fade-up mb-12 max-w-2xl">
          <span className={EYEBROW}>How it works</span>
          <h2 className="text-3xl leading-[1.22] font-normal tracking-[-0.028em] sm:text-4xl">
            From CNPJ to active identity, in four steps.
          </h2>
        </div>
        <div ref={grade} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASSOS.map(({ titulo, texto, Icone }, i) => (
            <div
              key={titulo}
              className="landing-fade-up group ic-trigger rounded-2xl border border-border bg-white p-6"
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-[#f4f2ed] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  <Icone className="size-7" />
                </span>
                <span className="glina-rotulo text-[#8a6a44] tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mb-1.5 text-[17px] font-medium text-[#8a6a44]">{titulo}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{texto}</p>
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
    <section id="seguranca" className="scroll-mt-16 bg-white py-24">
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
    <section id="identidade" className="scroll-mt-16 bg-[#f4f2ed] py-24">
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
    p: 'Do I have to register again for each customer?',
    r: 'No. Each CNPJ has a single identity, verified once and accepted by any payer in the network.',
  },
  {
    p: 'Who can create the company identity?',
    r: 'A representative whose CPF is in the Revenue Service partner registry (QSA) and who passes the liveness check.',
  },
  {
    p: 'How do you confirm the bank account belongs to the company?',
    r: 'We look up the holder of the account or Pix key. Only an account held by the company’s own CNPJ is accepted.',
  },
  {
    p: 'What if someone tries to change the receiving account?',
    r: 'Changing it is a sensitive action: it requires a passkey or authenticator code on the spot, and the new account goes through the same ownership check. Everything is recorded in the audit trail.',
  },
  {
    p: 'Do I need a password?',
    r: 'No. You sign in with a passkey (device biometrics or PIN). On a device without a passkey, you use an authenticator app with a TOTP code.',
  },
];

function Duvidas() {
  const cabeca = useVisivel();
  const lista = useVisivel();
  return (
    <section id="duvidas" className="scroll-mt-16 bg-[#fdfbf8] py-24">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <div ref={cabeca} className="landing-fade-up flex flex-col">
          <span className={EYEBROW}>FAQ</span>
          <h2 className="mb-8 text-3xl leading-[1.22] font-normal tracking-[-0.028em] sm:text-4xl">
            Frequently asked questions
          </h2>
          <div>
            <BotaoPrincipal to="/cadastro">Get started</BotaoPrincipal>
          </div>
          <a href={`mailto:${EMAIL_CONTATO}`} className="group mt-12 flex items-end lg:mt-auto">
            <div className="relative size-24 shrink-0 sm:size-28">
              <div className="from-primary absolute inset-0 rounded-3xl bg-gradient-to-br to-[#c9a48a] shadow-[0_16px_40px_-16px_color-mix(in_srgb,var(--primary)_80%,transparent)]" />
              {/* Recorta só os lados e a base, para a cabeça passar do quadro */}
              <div className="absolute inset-0 [clip-path:inset(-45%_0_0_0_round_0_0_1.5rem_1.5rem)]">
                <img
                  src={fotoContato}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="absolute bottom-0 left-1/2 w-[125%] max-w-none origin-bottom -translate-x-1/2 transition-transform duration-500 group-hover:scale-[1.04]"
                />
              </div>
            </div>
            <div className="bg-card relative z-10 mb-3 -ml-10 rounded-2xl px-5 py-3.5 shadow-[0_12px_32px_-12px_rgba(15,23,42,0.35)] transition-transform duration-300 group-hover:translate-x-1">
              <span className="text-sm font-semibold">Still unsure? Talk to us</span>
            </div>
          </a>
        </div>
        <div ref={lista}>
          {DUVIDAS.map(({ p, r }, i) => (
            <details
              key={p}
              open={i === 0}
              className="landing-fade-up group border-b"
              style={{ transitionDelay: `${i * 70}ms` }}
            >
              <summary className="flex cursor-pointer list-none items-baseline gap-3.5 rounded-md py-6 outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&::-webkit-details-marker]:hidden">
                <span className="glina-rotulo text-[#8a6a44] tabular-nums">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span className="flex-1 text-lg font-normal">{p}</span>
                <span
                  className="relative size-4 shrink-0 self-center text-[#8a6a44]"
                  aria-hidden="true"
                >
                  <span className="absolute top-1/2 left-0 h-0.5 w-4 -translate-y-1/2 rounded-full bg-current" />
                  <span className="absolute top-0 left-1/2 h-4 w-0.5 -translate-x-1/2 rounded-full bg-current transition-transform duration-300 group-open:scale-y-0" />
                </span>
              </summary>
              <p className="text-muted-foreground pr-8 pb-6 pl-8 text-sm leading-relaxed">{r}</p>
            </details>
          ))}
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
  return (
    <footer className="glina-claro bg-[#2c2924]">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center justify-between gap-4 px-6 py-10 sm:flex-row">
        <Logo className="text-base" />
        <nav className="flex flex-wrap justify-center gap-x-7 gap-y-3">
          {NAV.map(({ rotulo, href }) => (
            <a
              key={href}
              href={href}
              className="glina-rotulo transition-colors hover:text-[#c9a48a]"
            >
              {rotulo}
            </a>
          ))}
        </nav>
        <span className="text-muted-foreground text-xs">© {new Date().getFullYear()} ID trust</span>
      </div>
    </footer>
  );
}

export function PaginaInicial() {
  return (
    <div lang="en" className="tema-glina overflow-x-clip">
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
