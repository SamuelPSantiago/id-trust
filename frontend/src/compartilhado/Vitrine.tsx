import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  IconeAprovado,
  IconeBanco,
  IconeCarteira,
  IconeDigital,
  IconeEmpresa,
  IconeEscudo,
  IconeRosto,
  IconeSetaDireita,
  IconeSocios,
  IconeTroca,
} from './icones/icones';
import { LogoIcone } from './Logo';
import { cn } from './ui/utils';
import './vitrine.css';

// Mecânica do auth-showcase do mypockt: autoplay, barra de progresso e troca deslizante.
const AUTOPLAY_MS = 6500;
const MOVIMENTO_REDUZIDO = '(prefers-reduced-motion: reduce)';

function useMovimentoReduzido() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(MOVIMENTO_REDUZIDO);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(MOVIMENTO_REDUZIDO).matches,
  );
}

function usePaginaOculta() {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener('visibilitychange', cb);
      return () => document.removeEventListener('visibilitychange', cb);
    },
    () => document.hidden,
  );
}

const atraso = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

// Tons dos ícones 2D: branco sobre os blocos coloridos (o tom 4 é a cor do bloco, para os
// detalhes não sumirem) ou derivados da cor de cada linha de camada.
const branco = (fundo: string) =>
  ({
    '--ic-1': '#fff',
    '--ic-2': 'rgba(255, 255, 255, 0.75)',
    '--ic-3': 'rgba(255, 255, 255, 0.5)',
    '--ic-4': fundo,
  }) as CSSProperties;
const tons = (cor: string) =>
  ({
    '--ic-1': cor,
    '--ic-2': `color-mix(in srgb, ${cor} 55%, white)`,
    '--ic-3': `color-mix(in srgb, ${cor} 28%, white)`,
    '--ic-4': `color-mix(in srgb, ${cor} 8%, white)`,
  }) as CSSProperties;

/** Sublinhado à mão que se desenha sob as palavras em destaque. */
function Destaque({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        viewBox="0 0 200 10"
        preserveAspectRatio="none"
        className="text-brand pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full overflow-visible"
        aria-hidden="true"
      >
        <path
          d="M2 7 C 50 4.6, 120 4, 198 5.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset="1"
          className="vt-draw"
          style={{ animationDelay: '0.55s', animationDuration: '0.8s' }}
        />
      </svg>
    </span>
  );
}

/* ---------- Slide 1: uma identidade para todos os pagadores ---------- */

const CENTRO = { x: 260, y: 200 };
const PAGADORES = [
  { nome: 'Rede de varejo', Icone: IconeEmpresa, de: '#38BDF8', ate: '#0284C7', x: 78, y: 62 },
  { nome: 'Indústria', Icone: IconeEmpresa, de: '#A78BFA', ate: '#7C3AED', x: 442, y: 62 },
  { nome: 'Hospital', Icone: IconeEmpresa, de: '#34D399', ate: '#059669', x: 78, y: 318 },
  { nome: 'Prefeitura', Icone: IconeBanco, de: '#FBBF24', ate: '#EA580C', x: 442, y: 318 },
].map((p) => {
  // A linha sai do centro e chega embaixo do rótulo (linha de cima) ou em cima do bloco (linha de baixo).
  const fimY = p.y < CENTRO.y ? p.y + 92 : p.y - 44;
  return {
    ...p,
    caminho: `M${CENTRO.x} ${CENTRO.y} C ${(p.x + CENTRO.x) / 2} ${CENTRO.y}, ${p.x} ${(fimY + CENTRO.y) / 2}, ${p.x} ${fimY}`,
  };
});

function IlustracaoIdentidade() {
  return (
    <>
      <svg className="absolute top-0 left-0" width="520" height="400" viewBox="0 0 520 400">
        {PAGADORES.map((p, i) => (
          <path
            key={p.nome}
            d={p.caminho}
            fill="none"
            stroke={p.ate}
            strokeOpacity="0.45"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1"
            strokeDashoffset="1"
            className="vt-draw"
            style={{ ...atraso(0.5 + i * 0.1), animationDuration: '0.8s' }}
          />
        ))}
      </svg>
      {PAGADORES.map((p, i) =>
        [0, 1].map((n) => (
          <span
            key={`${p.nome}-${n}`}
            className="vt-travel absolute top-0 left-0 size-2.5 rounded-full"
            style={{
              offsetPath: `path('${p.caminho}')`,
              background: p.ate,
              boxShadow: `0 0 0 4px ${p.ate}33, 0 0 12px ${p.ate}`,
              ...atraso(1.3 + i * 0.25 + n * 1.1),
            }}
          />
        )),
      )}
      {PAGADORES.map((p, i) => (
        <div
          key={p.nome}
          className="absolute flex w-[130px] -translate-x-1/2 -translate-y-[38px] flex-col items-center"
          style={{ left: p.x, top: p.y }}
        >
          <div
            className="vt-anim vt-pop grid size-[76px] place-items-center rounded-[24px] border-4 border-[var(--vt-surface-border)] text-white"
            style={{
              background: `linear-gradient(135deg, ${p.de}, ${p.ate})`,
              boxShadow: `0 16px 30px -12px ${p.ate}`,
              ...atraso(0.15 + i * 0.1),
            }}
          >
            <p.Icone className="size-10" style={branco(p.ate)} />
          </div>
          <div className="vt-anim vt-fade-up mt-2 text-center" style={atraso(0.45 + i * 0.1)}>
            <p className="text-muted-foreground text-xs font-medium whitespace-nowrap">{p.nome}</p>
            <p
              className="vt-anim vt-pop inline-flex items-center gap-1 text-sm font-semibold text-[#059669]"
              style={atraso(1.8 + i * 0.15)}
            >
              <IconeAprovado className="icone-sucesso size-4" />
              Vinculado
            </p>
          </div>
        </div>
      ))}
      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: CENTRO.x, top: CENTRO.y }}
      >
        <div className="vt-anim vt-pop relative" style={atraso(0.05)}>
          <span
            className="vt-hub-pulse border-brand/60 absolute inset-0 rounded-[28px] border-2"
            style={atraso(2.2)}
          />
          <div className="relative flex w-[220px] flex-col items-center rounded-[28px] border border-[var(--vt-surface-border)] bg-[var(--vt-surface)] px-5 py-4 shadow-[0_24px_50px_-18px_rgba(8,94,138,0.55)]">
            <div className="text-muted-foreground flex items-center gap-1.5 text-[13px] font-medium">
              <LogoIcone className="text-foreground size-4" />
              Identidade verificada
            </div>
            <p className="mt-1.5 text-[19px] leading-tight font-semibold tracking-tight">
              Padaria Aurora Ltda
            </p>
            <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">12.345.678/0001-90</p>
            <span
              className="vt-anim vt-pop mt-2 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]"
              style={atraso(1.6)}
            >
              4 de 4 camadas
            </span>
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------- Slide 2: verificação em camadas ---------- */

const CAMADAS = [
  {
    titulo: 'Empresa ativa',
    detalhe: 'CNPJ na Receita Federal',
    Icone: IconeEmpresa,
    cor: '#0284C7',
  },
  {
    titulo: 'CPF no quadro societário',
    detalhe: 'QSA da empresa',
    Icone: IconeSocios,
    cor: '#7C3AED',
  },
  {
    titulo: 'Prova de vida',
    detalhe: 'Validação facial no gov.br',
    Icone: IconeRosto,
    cor: '#059669',
  },
  {
    titulo: 'Titularidade da conta',
    detalhe: 'Conta no CNPJ da empresa',
    Icone: IconeBanco,
    cor: '#EA580C',
  },
];

function IlustracaoCamadas() {
  return (
    <>
      <div className="absolute inset-x-0 top-[16px] flex justify-center">
        <div
          className="vt-anim vt-drop w-[400px] rounded-[28px] border border-[var(--vt-surface-border)] bg-[var(--vt-surface)] p-5 shadow-[var(--vt-shadow)]"
          style={atraso(0.05)}
        >
          <div className="flex items-center justify-between">
            <p className="text-[17px] font-semibold">Verificação da identidade</p>
            <span
              className="vt-anim vt-pop rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-xs font-semibold text-[#15803D]"
              style={atraso(0.4 + CAMADAS.length * 0.35)}
            >
              Aprovada
            </span>
          </div>
          <div className="mt-4 space-y-3.5">
            {CAMADAS.map((c, i) => (
              <div
                key={c.titulo}
                className="vt-anim vt-fade-up flex items-center gap-3"
                style={atraso(0.3 + i * 0.35)}
              >
                <div
                  className="grid size-12 shrink-0 place-items-center rounded-2xl"
                  style={{
                    color: c.cor,
                    background: `color-mix(in srgb, ${c.cor} 14%, transparent)`,
                  }}
                >
                  <c.Icone className="size-7" style={tons(c.cor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] leading-tight font-medium">{c.titulo}</p>
                  <p className="text-muted-foreground mt-0.5 text-[13px]">{c.detalhe}</p>
                </div>
                <span
                  className="vt-anim vt-pop grid size-7 place-items-center"
                  style={atraso(0.6 + i * 0.35)}
                >
                  <IconeAprovado className="icone-sucesso size-7" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div
        className="vt-tile absolute top-[300px] left-[24px] grid size-[84px] place-items-center rounded-[28%] border-4 border-[var(--vt-surface-border)] text-white"
        style={
          {
            '--vt-rot': '-8deg',
            background: 'linear-gradient(135deg, #38BDF8, #0A78A8)',
            boxShadow: '0 18px 34px -14px #0A78A8',
            animationDelay: '1.9s, 2.6s',
          } as CSSProperties
        }
      >
        <IconeEscudo className="size-12" style={branco('#0A78A8')} />
      </div>
    </>
  );
}

/* ---------- Slide 3: troca de conta protegida ---------- */

const CODIGO = '482915';

function IlustracaoTroca() {
  return (
    <>
      <div className="absolute inset-x-0 top-[10px] flex justify-center">
        <div
          className="vt-anim vt-drop flex w-[460px] items-start gap-4 rounded-[28px] border border-[var(--vt-surface-border)] bg-[var(--vt-surface)] p-5 shadow-[var(--vt-shadow)]"
          style={atraso(0.15)}
        >
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-[#FBBF24] to-[#EA580C] text-white shadow-md shadow-[#EA580C]/30">
            <IconeTroca className="size-8" style={branco('#EA580C')} />
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-medium">Portal do fornecedor</p>
            <p className="mt-0.5 text-[17px] leading-snug font-semibold">
              Pedido de troca de conta
            </p>
            <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
              Para mudar a conta de recebimento, confirme que é você.
            </p>
          </div>
        </div>
      </div>
      {/* Passkey, "ou" e código numa linha centralizada, alinhados pelo meio do bloco da passkey. */}
      <div className="absolute inset-x-0 top-[196px] flex items-start justify-center gap-5">
        <div className="flex flex-col items-center">
          <div className="relative">
            <span
              className="vt-hub-pulse border-brand/70 absolute inset-0 rounded-[28%] border-2"
              style={atraso(1.2)}
            />
            <div
              className="vt-anim vt-pop relative grid size-[92px] place-items-center rounded-[28%] border-4 border-[var(--vt-surface-border)] text-white"
              style={{
                background: 'linear-gradient(135deg, #38BDF8, #0A78A8)',
                boxShadow: '0 18px 34px -14px #0A78A8',
                ...atraso(0.6),
              }}
            >
              <IconeDigital className="size-12" style={branco('#0A78A8')} />
            </div>
          </div>
          <p className="vt-anim vt-fade-up mt-2.5 text-sm font-semibold" style={atraso(0.8)}>
            Passkey
          </p>
        </div>
        <p
          className="vt-anim vt-fade-up text-muted-foreground mt-[36px] text-sm font-medium"
          style={atraso(0.9)}
        >
          ou
        </p>
        <div className="mt-[21px] flex flex-col items-center">
          <div className="flex gap-1.5">
            {CODIGO.split('').map((digito, i) => (
              <span
                key={i}
                className="vt-anim vt-pop grid h-[50px] w-[38px] place-items-center rounded-xl border border-[var(--vt-surface-border)] bg-[var(--vt-surface)] font-mono text-[22px] font-semibold shadow-[var(--vt-shadow)]"
                style={atraso(1 + i * 0.12)}
              >
                {digito}
              </span>
            ))}
          </div>
          <p className="vt-anim vt-fade-up mt-2.5 text-sm font-semibold" style={atraso(1.1)}>
            Código do autenticador
          </p>
        </div>
      </div>
      <div className="absolute inset-x-0 top-[340px] flex justify-center">
        <span
          className="vt-anim vt-pop inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-lg font-semibold tracking-tight text-white shadow-lg shadow-[#16A34A]/30"
          style={atraso(2.1)}
        >
          <IconeAprovado className="size-5" style={branco('#16A34A')} />
          Troca confirmada
        </span>
      </div>
    </>
  );
}

/* ---------- Slide 4: validação de boleto e conta ---------- */

const LINHA_DIGITAVEL = ['23793.38128', '60082.677139', '52000.063305', '1', '98760000438000'];
const CONFERENCIAS = [
  { titulo: 'Beneficiário', detalhe: 'CNPJ do fornecedor', Icone: IconeEmpresa, cor: '#0284C7' },
  { titulo: 'Banco', detalhe: 'Mesmo da conta verificada', Icone: IconeBanco, cor: '#EA580C' },
  { titulo: 'Vencimento', detalhe: '05/11/2026, em dia', Icone: IconeCarteira, cor: '#7C3AED' },
];

function IlustracaoValidacao() {
  const fim = 1.1 + CONFERENCIAS.length * 0.35;
  return (
    <>
      <div className="absolute inset-x-0 top-0 flex justify-center">
        <div
          className="vt-anim vt-drop w-[440px] rounded-[28px] border border-[var(--vt-surface-border)] bg-[var(--vt-surface)] p-5 shadow-[var(--vt-shadow)]"
          style={atraso(0.05)}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-muted-foreground text-xs font-medium">Boleto recebido</p>
              <p className="mt-0.5 truncate text-[17px] leading-snug font-semibold">
                Padaria Aurora Ltda
              </p>
            </div>
            <p className="shrink-0 text-[19px] font-semibold tracking-tight tabular-nums">
              R$ 4.380,00
            </p>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-2 gap-y-1 rounded-xl bg-[color-mix(in_srgb,var(--primary)_6%,white)] px-3 py-2 font-mono text-[13px] font-medium">
            {LINHA_DIGITAVEL.map((bloco, i) => (
              <span key={i} className="vt-anim vt-fade-up" style={atraso(0.35 + i * 0.08)}>
                {bloco}
              </span>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            {CONFERENCIAS.map((c, i) => (
              <div
                key={c.titulo}
                className="vt-anim vt-fade-up flex items-center gap-3"
                style={atraso(0.9 + i * 0.35)}
              >
                <div
                  className="grid size-11 shrink-0 place-items-center rounded-2xl"
                  style={{ background: `color-mix(in srgb, ${c.cor} 14%, transparent)` }}
                >
                  <c.Icone className="size-6" style={tons(c.cor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-tight font-medium">{c.titulo}</p>
                  <p className="text-muted-foreground mt-0.5 text-[13px]">{c.detalhe}</p>
                </div>
                <span
                  className="vt-anim vt-pop inline-flex items-center gap-1 text-sm font-semibold text-[#059669]"
                  style={atraso(1.15 + i * 0.35)}
                >
                  <IconeAprovado className="icone-sucesso size-5" />
                  Confere
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 top-[350px] flex justify-center">
        <span
          className="vt-anim vt-pop inline-flex items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-1.5 text-lg font-semibold tracking-tight text-white shadow-lg shadow-[#16A34A]/30"
          style={atraso(fim)}
        >
          <IconeAprovado className="size-5" style={branco('#16A34A')} />
          Pode pagar
        </span>
      </div>
    </>
  );
}

const SLIDES = [
  {
    chave: 'identidade',
    Ilustracao: IlustracaoIdentidade,
    titulo: (
      <>
        Uma identidade, <Destaque>aceita por todos</Destaque> os pagadores
      </>
    ),
    subtitulo:
      'Verifique a empresa uma vez e vincule-se a qualquer pagador da rede sem repetir o cadastro.',
  },
  {
    chave: 'camadas',
    Ilustracao: IlustracaoCamadas,
    titulo: (
      <>
        Quatro camadas de <Destaque>verificação</Destaque>
      </>
    ),
    subtitulo:
      'Receita Federal, quadro societário, prova de vida e titularidade da conta, cada uma com o resultado à vista.',
  },
  {
    chave: 'troca',
    Ilustracao: IlustracaoTroca,
    titulo: (
      <>
        Troca de conta só com <Destaque>a sua confirmação</Destaque>
      </>
    ),
    subtitulo:
      'Mudar os dados bancários exige a passkey ou o código do autenticador do representante.',
  },
  {
    chave: 'validacao',
    Ilustracao: IlustracaoValidacao,
    titulo: (
      <>
        Boleto conferido <Destaque>antes de pagar</Destaque>
      </>
    ),
    subtitulo:
      'Beneficiário, banco e chave Pix conferidos com a conta verificada do fornecedor, direto do ERP.',
  },
];

type Direcao = 'proximo' | 'anterior';

export function Vitrine() {
  // 1. Hooks
  const reduzido = useMovimentoReduzido();
  const oculta = usePaginaOculta();
  const [indice, setIndice] = useState(0);
  const [direcao, setDirecao] = useState<Direcao>('proximo');
  // O slide que sai fica montado enquanto some, para o painel nunca ficar vazio.
  const [saindo, setSaindo] = useState<number | null>(null);

  // Autoplay por timer (não pelo fim da barra) para funcionar também com movimento reduzido;
  // pausa com a aba oculta e retoma de onde parou.
  const gasto = useRef({ indice, ms: 0 });
  useEffect(() => {
    if (oculta) return;
    const ja = gasto.current.indice === indice ? gasto.current.ms : 0;
    const inicio = performance.now() - ja;
    const id = window.setTimeout(() => {
      setDirecao('proximo');
      setSaindo(indice);
      setIndice((indice + 1) % SLIDES.length);
    }, AUTOPLAY_MS - ja);
    return () => {
      window.clearTimeout(id);
      gasto.current = { indice, ms: performance.now() - inicio };
    };
  }, [indice, oculta]);

  // 2. Handlers
  function irPara(alvo: number) {
    const proximo = (alvo + SLIDES.length) % SLIDES.length;
    if (proximo === indice) return;
    setDirecao(alvo < indice ? 'anterior' : 'proximo');
    setSaindo(indice);
    setIndice(proximo);
  }

  // 4. Render
  // Ordenados pelo índice para o React não reordenar o DOM e reiniciar as animações.
  const montados = (saindo === null ? [indice] : [saindo, indice]).sort((a, b) => a - b);
  const botaoSeta =
    'grid size-10 place-items-center rounded-full bg-[var(--vt-control)] text-[var(--vt-control-fg)] transition hover:scale-105 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:scale-95 cursor-pointer';

  return (
    <aside className="vitrine relative hidden flex-col items-center justify-center overflow-hidden px-10 py-12 lg:flex">
      <div className="grid">
        {montados.map((i) => {
          const { chave, Ilustracao, titulo, subtitulo } = SLIDES[i];
          const estaSaindo = i !== indice;
          return (
            <div
              key={chave}
              aria-hidden={estaSaindo || undefined}
              inert={estaSaindo}
              onAnimationEnd={(e) => {
                if (estaSaindo && e.target === e.currentTarget) setSaindo(null);
              }}
              className={cn(
                'col-start-1 row-start-1 flex flex-col items-center',
                estaSaindo
                  ? cn(
                      'pointer-events-none',
                      direcao === 'proximo' ? 'vt-slide-out-next' : 'vt-slide-out-prev',
                    )
                  : direcao === 'proximo'
                    ? 'vt-slide-next'
                    : 'vt-slide-prev',
              )}
            >
              <div
                className="relative h-[400px] w-[520px] [zoom:0.8] xl:[zoom:1]"
                aria-hidden="true"
              >
                <Ilustracao />
              </div>
              <div className="vt-slide-texto mt-12 flex min-h-[160px] max-w-[480px] flex-col items-center text-center">
                <h2 className="text-foreground text-[32px] leading-[1.18] font-semibold tracking-tight text-balance">
                  {titulo}
                </h2>
                <p
                  className="vt-anim vt-fade-up text-muted-foreground mt-4 max-w-[400px] text-[15px] leading-relaxed"
                  style={atraso(0.3)}
                >
                  {subtitulo}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={() => irPara(indice - 1)}
          aria-label="Slide anterior"
          className={botaoSeta}
        >
          <IconeSetaDireita className="icone-mono size-5 -scale-x-100" />
        </button>
        <div className="flex items-center gap-2">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.chave}
              type="button"
              onClick={() => irPara(i)}
              aria-label={`Ir para o slide ${i + 1}`}
              aria-current={i === indice}
              className={cn(
                'relative h-2 cursor-pointer overflow-hidden rounded-full transition-all duration-500 ease-out',
                i === indice
                  ? 'bg-primary/25 w-10'
                  : 'hover:bg-muted-foreground/40 w-2 bg-[var(--vt-dot)]',
              )}
            >
              {i === indice && (
                <span
                  className={cn(
                    'bg-primary absolute inset-0 rounded-full',
                    !reduzido && 'vt-progress',
                  )}
                  style={{
                    animationDuration: `${AUTOPLAY_MS}ms`,
                    animationPlayState: oculta ? 'paused' : 'running',
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => irPara(indice + 1)}
          aria-label="Próximo slide"
          className={botaoSeta}
        >
          <IconeSetaDireita className="icone-mono size-5" />
        </button>
      </div>
    </aside>
  );
}
