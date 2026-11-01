import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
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
  IconeProvaDeVida,
  IconeSetaBaixo,
  IconeSetaDireita,
  IconeSocios,
  IconeTrilha,
} from './icones/icones';
import { Logo } from './Logo';
import { Button } from './ui/button';
import { cn } from './ui/utils';

// Inspirada na LP do mypockt: pílulas, entrada palavra a palavra, cenas animadas e fade-up no scroll.

// shortcut: --primary e os tons dos ícones ficam presos à LP com o mesmo valor do PR de identidade
// visual (#12); quando ele entrar, dá para tirar este estilo e herdar os tokens globais.
const TONS_MARCA = {
  '--primary': '#0a78a8',
  '--ic-1': '#0a78a8',
  '--ic-2': 'var(--brand)',
  '--ic-3': 'color-mix(in srgb, var(--brand) 38%, white)',
  '--ic-4': 'color-mix(in srgb, var(--brand) 8%, white)',
} as CSSProperties;

// Ícones sobre fundo escuro (cartão do pagador e botão verde).
const TONS_CLAROS = {
  '--ic-1': '#ffffff',
  '--ic-2': 'rgba(255,255,255,.75)',
  '--ic-3': 'rgba(255,255,255,.45)',
  '--ic-4': 'rgba(255,255,255,.2)',
} as CSSProperties;

const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

const PILL = 'h-11 rounded-full border border-border/60 bg-background shadow-sm';
const FLOAT_CARD =
  'rounded-2xl border border-border/60 bg-card shadow-[0_18px_40px_-16px_rgba(15,23,42,0.35)]';
const EYEBROW = 'mb-4 inline-block text-sm font-semibold uppercase tracking-[0.2em] text-primary';

const NAV = [
  { rotulo: 'Como funciona', href: '#como-funciona' },
  { rotulo: 'Segurança', href: '#seguranca' },
  { rotulo: 'Para quem', href: '#para-quem' },
  { rotulo: 'Dúvidas', href: '#duvidas' },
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

function Sublinhado({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 300 12"
      preserveAspectRatio="none"
      className={cn('absolute -bottom-2 left-0 h-3 w-full', className)}
      style={style}
      aria-hidden="true"
    >
      <path
        d="M2 9 C 60 3, 140 3, 200 6 S 280 9, 298 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        pathLength={1}
      />
    </svg>
  );
}

function Flutuante({
  entradaMs,
  duracaoS,
  className,
  children,
}: {
  entradaMs: number;
  duracaoS: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('absolute', className)}>
      <div className="landing-pop-in" style={delay(entradaMs)}>
        <div
          className="landing-float"
          style={{ animationDuration: `${duracaoS}s`, animationDelay: `${-duracaoS / 3}s` }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

function BotaoPrincipal({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Button
      asChild
      size="lg"
      className="group h-12 gap-2 ic-trigger rounded-full px-6 text-base shadow-[0_10px_30px_-12px_rgba(10,120,168,0.7)]"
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
    <nav className="fixed inset-x-0 top-0 z-50 pt-3 pb-3 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
      <div className="mx-auto flex max-w-[1038px] items-center justify-between gap-2 px-4 sm:px-6">
        <a href="#" className={cn(PILL, 'flex items-center px-4')}>
          <Logo />
        </a>
        <div className={cn(PILL, 'hidden items-center px-1.5 lg:flex')}>
          {NAV.map(({ rotulo, href }) => (
            <a
              key={href}
              href={href}
              className="text-muted-foreground rounded-full px-4 py-2 text-sm font-medium transition-colors hover:text-primary"
            >
              {rotulo}
            </a>
          ))}
        </div>
        <div className="flex gap-2">
          <Button asChild variant="ghost" className={cn(PILL, 'px-4 max-sm:hidden sm:px-5')}>
            <Link to="/fornecedor/entrar">Entrar</Link>
          </Button>
          <Button asChild className="h-11 rounded-full px-4 shadow-sm sm:px-5">
            <Link to="/fornecedor/cadastro">Criar identidade</Link>
          </Button>
        </div>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */

const TITULO = 'A identidade do fornecedor,';

function Hero() {
  const palavras = TITULO.split(' ');
  const destaqueMs = 80 + palavras.length * 55;
  return (
    <section className="relative overflow-x-clip pt-32 pb-12 sm:pt-36 lg:pt-40">
      <div className="mx-auto max-w-[1038px] px-6 text-center">
        <h1 className="mx-auto mb-5 max-w-3xl text-4xl leading-[1.1] font-bold tracking-tight sm:text-5xl">
          {palavras.map((p, i) => (
            <span key={i}>
              <span className="landing-enter inline-block" style={delay(80 + i * 55)}>
                {p}
              </span>{' '}
            </span>
          ))}
          <span
            className="landing-enter relative inline-block whitespace-nowrap text-primary"
            style={delay(destaqueMs)}
          >
            verificada uma vez.
            <Sublinhado
              className="landing-draw text-primary/60"
              style={{ '--draw-delay': `${destaqueMs + 450}ms` } as CSSProperties}
            />
          </span>
        </h1>
        <p
          className="landing-enter text-muted-foreground mx-auto mb-8 max-w-xl text-base leading-relaxed sm:text-lg"
          style={delay(450)}
        >
          Empresa, sócio, prova de vida e conta bancária conferidos na origem. O seu contas a pagar
          só paga quem é quem diz ser, e nenhuma troca de conta passa sem prova.
        </p>
        <div
          className="landing-enter flex flex-col items-center justify-center gap-3 sm:flex-row"
          style={delay(550)}
        >
          <BotaoPrincipal to="/fornecedor/cadastro">Criar a identidade da empresa</BotaoPrincipal>
          <Button
            asChild
            variant="ghost"
            size="lg"
            className={cn(PILL, 'ic-trigger h-12 gap-2 px-6 text-base')}
          >
            <a href="#como-funciona">
              Ver como funciona
              <IconeSetaBaixo className="size-5" />
            </a>
          </Button>
        </div>
      </div>
      <PalcoHero />
    </section>
  );
}

const CAMADAS = [
  { titulo: 'Empresa ativa na Receita', detalhe: 'CNPJ 11.222.333/0001-81', Icone: IconeEmpresa },
  { titulo: 'CPF no quadro societário', detalhe: 'ANA SOUZA · ***456789**', Icone: IconeSocios },
  { titulo: 'Prova de vida', detalhe: 'Biometria facial autorizada', Icone: IconeProvaDeVida },
  { titulo: 'Titularidade da conta', detalhe: 'Chave Pix do próprio CNPJ', Icone: IconeCarteira },
];
// 0 parado, 1–4 uma camada aprovada por passo, 5–7 identidade ativa
const CICLO_HERO = 8;

function PalcoHero() {
  const [ref, tick] = useTicker(1100);
  const passo = tick % CICLO_HERO;
  const ativa = passo > CAMADAS.length;

  return (
    <div ref={ref} className="relative mx-auto mt-14 max-w-[1038px] px-6">
      <div
        className="landing-pop-in absolute inset-x-6 top-[18%] bottom-0 mx-auto max-w-[880px] rounded-t-[40px] bg-gradient-to-b from-primary/10 via-primary/[0.04] to-transparent sm:rounded-t-[56px]"
        style={delay(150)}
      />
      <div className="landing-breathe pointer-events-none absolute top-1/3 left-1/2 h-72 w-[36rem] max-w-full -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <div className="landing-pop-in relative mx-auto max-w-md" style={delay(250)}>
        <div className={cn(FLOAT_CARD, 'overflow-hidden text-left')}>
          <div className="flex items-center gap-3 border-b px-5 py-4">
            <span className="bg-brand/10 flex size-10 items-center justify-center rounded-xl">
              <IconeEmpresa className="size-6" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">METALURGICA HORIZONTE LTDA</p>
              <p className="text-muted-foreground text-xs">Identidade do fornecedor</p>
            </div>
            <span
              key={String(ativa)}
              className={cn(
                'landing-pop rounded-full px-2.5 py-1 text-xs font-medium',
                ativa ? 'bg-emerald-500/15 text-emerald-700' : 'bg-amber-500/15 text-amber-700',
              )}
            >
              {ativa ? 'Ativa' : 'Em verificação'}
            </span>
          </div>
          <ul className="divide-y">
            {CAMADAS.map(({ titulo, detalhe, Icone }, i) => {
              const ok = passo > i;
              return (
                <li key={titulo} className="flex items-center gap-3 px-5 py-3.5">
                  <Icone className="size-5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{titulo}</p>
                    <p className="text-muted-foreground truncate text-xs">{detalhe}</p>
                  </div>
                  {ok ? (
                    <IconeAprovado className="icone-sucesso landing-pop size-6 shrink-0" />
                  ) : (
                    <IconeCirculo className="icone-mono size-6 shrink-0 animate-pulse" />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <Flutuante entradaMs={700} duracaoS={5} className="top-[8%] left-[2%] max-lg:hidden">
        <div className={cn(FLOAT_CARD, 'flex items-center gap-2.5 py-2.5 pr-4 pl-2.5 text-sm')}>
          <span className="bg-brand/10 flex size-8 items-center justify-center rounded-lg">
            <IconeDigital className="size-5" />
          </span>
          Entrou com passkey
        </div>
      </Flutuante>
      <Flutuante entradaMs={950} duracaoS={6} className="top-[46%] right-[1%] max-lg:hidden">
        <div className={cn(FLOAT_CARD, 'w-[240px] p-3 text-left')}>
          <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-rose-600">
            <IconeAlerta className="icone-perigo size-5" />
            Troca de conta barrada
          </div>
          <p className="text-[13px] leading-snug">
            Itaú 4321 / 98765-4 pertence a <strong>outro CNPJ</strong>. Nenhum pagamento sai.
          </p>
        </div>
      </Flutuante>
      <Flutuante entradaMs={1150} duracaoS={5.5} className="bottom-[8%] left-[1%] max-lg:hidden">
        <div
          className={cn(
            FLOAT_CARD,
            'flex w-[230px] items-center gap-2.5 py-2.5 pr-4 pl-2.5 text-left text-sm leading-snug',
          )}
        >
          <span className="bg-brand/10 flex size-8 items-center justify-center rounded-lg">
            <IconeBanco className="size-5" />
          </span>
          <span>
            <strong>INDÚSTRIA ALFA</strong> vinculou o fornecedor
          </span>
        </div>
      </Flutuante>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const PASSOS = [
  {
    titulo: 'Comece pelo CNPJ',
    texto:
      'O representante informa o CNPJ e os seus dados. Se a empresa já tem identidade, avisamos na hora.',
    Icone: IconeEmpresa,
  },
  {
    titulo: 'Confirme o canal',
    texto: 'Um código de uso único chega por e-mail ou telefone e prova que o contato é seu.',
    Icone: IconeEmail,
  },
  {
    titulo: 'Passe pelas 4 camadas',
    texto:
      'Situação na Receita, CPF no QSA, prova de vida e titularidade da conta inicial, cada uma com o seu resultado.',
    Icone: IconeProvaDeVida,
  },
  {
    titulo: 'Reuse em toda a rede',
    texto:
      'Uma identidade por CNPJ, aceita por qualquer pagador. Sem refazer cadastro a cada cliente.',
    Icone: IconeBanco,
  },
];

function ComoFunciona() {
  const cabeca = useVisivel();
  const grade = useVisivel();
  return (
    <section id="como-funciona" className="border-border/50 border-t py-20">
      <div className="mx-auto max-w-[1038px] px-6">
        <div ref={cabeca} className="landing-fade-up mb-12 max-w-2xl">
          <span className={EYEBROW}>Como funciona</span>
          <h2 className="text-4xl font-bold tracking-tight">
            Do CNPJ à identidade ativa, em quatro passos.
          </h2>
        </div>
        <div ref={grade} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PASSOS.map(({ titulo, texto, Icone }, i) => (
            <div
              key={titulo}
              className="landing-fade-up group ic-trigger rounded-3xl border border-primary/5 bg-primary/[0.04] p-6"
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <div className="mb-8 flex items-center justify-between">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                  <Icone className="size-7" />
                </span>
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <h3 className="mb-1.5 font-semibold tracking-tight">{titulo}</h3>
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
  { rotulo: 'Passkey no lugar de senha', Icone: IconeDigital, tom: '', fundo: 'bg-brand/10' },
  {
    rotulo: 'App autenticador (TOTP)',
    Icone: IconeCelular,
    tom: 'icone-aviso',
    fundo: 'bg-amber-500/10',
  },
  {
    rotulo: 'Reautenticação por ação',
    Icone: IconeEscudo,
    tom: 'icone-sucesso',
    fundo: 'bg-emerald-500/10',
  },
  { rotulo: 'Trilha de cada evento', Icone: IconeTrilha, tom: '', fundo: 'bg-brand/10' },
];

const CODIGO = '482913';
// 0–1 parado, 2–7 digitando, 8–11 conta trocada
const CICLO_SEG = 12;

function Seguranca() {
  const texto = useVisivel();
  const palco = useVisivel();
  return (
    <section id="seguranca" className="border-border/50 border-t py-20">
      <div className="mx-auto grid max-w-[1038px] items-center gap-12 px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
        <div ref={texto} className="landing-fade-up">
          <span className={EYEBROW}>Segurança</span>
          <h2 className="max-w-md text-4xl font-bold tracking-tight">
            Trocar a conta exige provar quem você é.
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md leading-relaxed">
            Golpe de troca de conta começa com um e-mail convincente. Aqui, toda ação sensível pede
            a passkey ou o código do autenticador na hora, e a conta nova precisa ser do mesmo CNPJ.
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

function PalcoSeguranca() {
  const [ref, tick] = useTicker(450);
  const passo = tick % CICLO_SEG;
  const digitado = CODIGO.slice(0, Math.max(0, Math.min(6, passo - 1)));
  const confirmado = passo >= 8;

  return (
    <div
      ref={ref}
      className="relative flex h-[440px] items-center justify-center overflow-hidden rounded-[32px] bg-gradient-to-b from-primary/10 via-primary/[0.04] to-transparent px-6"
    >
      <div className={cn(FLOAT_CARD, 'w-full max-w-sm p-6')}>
        <p className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          Ação sensível
        </p>
        <h3 className="mt-1 text-lg font-semibold">Trocar a conta de recebimento</h3>
        <div className="bg-muted/60 mt-4 rounded-xl px-4 py-3 text-sm">
          <p className="font-medium">Banco do Brasil · 1234 / 56789-0</p>
          <p className="text-muted-foreground text-xs">Titular: 11.222.333/0001-81</p>
        </div>
        <label className="mt-5 mb-1.5 block text-sm font-medium" htmlFor="codigo-demo">
          Código do autenticador
        </label>
        <input
          id="codigo-demo"
          readOnly
          tabIndex={-1}
          aria-hidden
          value={digitado}
          placeholder="000000"
          className={cn(
            'h-11 w-full rounded-xl border text-center font-mono text-lg tracking-[0.3em] outline-none',
            passo >= 1 && passo < 8 && 'border-primary ring-2 ring-primary/20',
            confirmado && 'border-emerald-500',
          )}
        />
        <div
          className={cn(
            'mt-4 flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-medium text-white transition-colors',
            confirmado ? 'bg-emerald-600' : 'bg-foreground',
          )}
        >
          {confirmado ? (
            <span className="landing-pop inline-flex items-center gap-1.5">
              <IconeAprovado className="size-5" style={TONS_CLAROS} />
              Conta trocada com segurança
            </span>
          ) : (
            'Confirmar'
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const PERFIS = [
  {
    caminho: '/fornecedor',
    titulo: 'Sou fornecedor',
    texto:
      'Crie e mantenha a identidade verificada da sua empresa e receba de todos os clientes com um único cadastro.',
    Icone: IconeEmpresa,
    escuro: false,
  },
  {
    caminho: '/pagador',
    titulo: 'Sou pagador',
    texto:
      'Busque, vincule e acompanhe fornecedores verificados. Saiba na hora quando uma conta muda.',
    Icone: IconeBanco,
    escuro: true,
  },
];

function ParaQuem() {
  const ref = useVisivel();
  return (
    <section id="para-quem" className="border-border/50 border-t py-20">
      <div ref={ref} className="mx-auto max-w-[1038px] px-6">
        <div className="landing-fade-up mb-12 max-w-2xl">
          <span className={EYEBROW}>Para quem</span>
          <h2 className="text-4xl font-bold tracking-tight">Os dois lados do pagamento.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {PERFIS.map(({ caminho, titulo, texto, Icone, escuro }, i) => (
            <Link
              key={caminho}
              to={caminho}
              className={cn(
                'landing-fade-up group ic-trigger flex min-h-[260px] flex-col rounded-3xl p-8 transition-transform duration-300 hover:-translate-y-1',
                escuro ? 'bg-primary text-white' : 'border border-primary/5 bg-primary/[0.04]',
              )}
              style={{ transitionDelay: `${i * 90}ms` }}
            >
              <span className="mb-auto flex size-14 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Icone className="size-8" />
              </span>
              <h3 className="mt-10 flex items-center gap-2 text-2xl font-semibold tracking-tight">
                {titulo}
                <IconeSetaDireita className="size-6" style={escuro ? TONS_CLAROS : undefined} />
              </h3>
              <p
                className={cn(
                  'mt-2 leading-relaxed',
                  escuro ? 'text-white/80' : 'text-muted-foreground',
                )}
              >
                {texto}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const DUVIDAS = [
  {
    p: 'Preciso refazer o cadastro para cada cliente?',
    r: 'Não. Cada CNPJ tem uma única identidade, verificada uma vez e aceita por qualquer pagador da rede.',
  },
  {
    p: 'Quem pode criar a identidade da empresa?',
    r: 'Um representante cujo CPF esteja no quadro societário (QSA) da Receita Federal e que passe pela prova de vida.',
  },
  {
    p: 'Como vocês confirmam que a conta bancária é da empresa?',
    r: 'Consultamos o titular da conta ou da chave Pix. Só é aceita uma conta cujo titular seja o próprio CNPJ.',
  },
  {
    p: 'E se alguém tentar trocar a conta de recebimento?',
    r: 'A troca é uma ação sensível: exige passkey ou código do autenticador na hora, e a conta nova passa pela mesma verificação de titularidade. Tudo fica registrado na trilha.',
  },
  {
    p: 'Preciso de senha?',
    r: 'Não. Você entra com uma passkey (biometria ou PIN do dispositivo). Num dispositivo sem passkey, usa um app autenticador com código TOTP.',
  },
];

function Duvidas() {
  const cabeca = useVisivel();
  const lista = useVisivel();
  return (
    <section id="duvidas" className="border-border/50 border-t py-20">
      <div className="mx-auto grid max-w-[1038px] gap-10 px-6 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <div ref={cabeca} className="landing-fade-up">
          <span className={EYEBROW}>Dúvidas</span>
          <h2 className="mb-8 text-4xl font-bold tracking-tight">Perguntas frequentes</h2>
          <BotaoPrincipal to="/fornecedor/cadastro">Começar agora</BotaoPrincipal>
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
                <span className="text-sm font-semibold text-primary tabular-nums">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span className="flex-1 text-lg font-medium transition-colors group-hover:text-primary">
                  {p}
                </span>
                <span
                  className="relative size-4 shrink-0 self-center text-primary"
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
    <section className="border-border/50 border-t py-24">
      <div ref={ref} className="landing-fade-up mx-auto max-w-3xl px-6 text-center">
        <span className={EYEBROW}>Comece hoje</span>
        <h2 className="mb-6 text-4xl leading-[1.1] font-bold tracking-tight">
          Pague fornecedores{' '}
          <span className="relative inline-block whitespace-nowrap">
            sem medo
            <Sublinhado className="landing-underline text-primary" />
          </span>{' '}
          de golpe.
        </h2>
        <p className="text-muted-foreground mx-auto mb-9 max-w-xl leading-relaxed">
          Crie a identidade verificada da sua empresa em minutos e use em todos os seus clientes.
        </p>
        <BotaoPrincipal to="/fornecedor/cadastro">Criar a identidade da empresa</BotaoPrincipal>
      </div>
    </section>
  );
}

function Rodape() {
  return (
    <footer className="border-border/40 border-t">
      <div className="text-muted-foreground mx-auto flex max-w-[1038px] flex-col items-center justify-between gap-3 px-6 py-8 text-sm sm:flex-row">
        <Logo className="text-foreground text-base" />
        <span>© {new Date().getFullYear()} ID trust · Identidades verificadas de fornecedores</span>
      </div>
    </footer>
  );
}

export function PaginaInicial() {
  return (
    <div className="overflow-x-clip" style={TONS_MARCA}>
      <Navbar />
      <main>
        <Hero />
        <ComoFunciona />
        <Seguranca />
        <ParaQuem />
        <Duvidas />
        <Chamada />
      </main>
      <Rodape />
    </div>
  );
}
