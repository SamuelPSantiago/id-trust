// Ícones 2D do Id Trust, no padrão do set do mypockt: grid 64×64, tons t1–t4 (preenchimento) e
// s1–s4 (traço) definidos por --ic-* em icones.css. Animações só rodam sob .ic-trigger:hover.
import { useId, type CSSProperties, type ReactNode, type SVGProps } from 'react';
import { cn } from '@/compartilhado/ui/utils';
import './icones.css';

export type IconeProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

function Icone({
  nome,
  className,
  children,
  ...props
}: IconeProps & { nome: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={24}
      height={24}
      aria-hidden="true"
      data-icone={nome}
      className={cn('icone', className)}
      {...props}
    >
      {children}
    </svg>
  );
}

const atraso = (d: string) => ({ '--d': d }) as CSSProperties;

export function IconeSetaDireita(props: IconeProps) {
  return (
    <Icone nome="seta-direita" {...props}>
      <g className="a-nudge">
        <path className="t2" d="M11 26H30V38H11A6 6 0 0 1 11 26Z" />
        <path
          className="t1 s1"
          strokeWidth="4"
          strokeLinejoin="round"
          d="M28 26H36V13L57 32L36 51V38H28Z"
        />
      </g>
    </Icone>
  );
}

export function IconeEmpresa(props: IconeProps) {
  return (
    <Icone nome="empresa" {...props}>
      <path className="t2 s2" strokeWidth="3" strokeLinejoin="round" d="M38 11L50 17V56.5H38Z" />
      <path
        className="t3"
        d="M43.5 24H45.5A1.5 1.5 0 0 1 47 25.5V27.5A1.5 1.5 0 0 1 45.5 29H43.5A1.5 1.5 0 0 1 42 27.5V25.5A1.5 1.5 0 0 1 43.5 24ZM43.5 34H45.5A1.5 1.5 0 0 1 47 35.5V37.5A1.5 1.5 0 0 1 45.5 39H43.5A1.5 1.5 0 0 1 42 37.5V35.5A1.5 1.5 0 0 1 43.5 34ZM43.5 44H45.5A1.5 1.5 0 0 1 47 45.5V47.5A1.5 1.5 0 0 1 45.5 49H43.5A1.5 1.5 0 0 1 42 47.5V45.5A1.5 1.5 0 0 1 43.5 44Z"
      />
      <path
        className="t3"
        d="M15 8H35A5 5 0 0 1 40 13V53A5 5 0 0 1 35 58H15A5 5 0 0 1 10 53V13A5 5 0 0 1 15 8Z"
      />
      <path
        className="t1 a-pop"
        d="M17 15H21A2 2 0 0 1 23 17V19A2 2 0 0 1 21 21H17A2 2 0 0 1 15 19V17A2 2 0 0 1 17 15ZM29 15H33A2 2 0 0 1 35 17V19A2 2 0 0 1 33 21H29A2 2 0 0 1 27 19V17A2 2 0 0 1 29 15Z"
      />
      <path
        className="t1 a-pop"
        style={atraso('.08s')}
        d="M17 25H21A2 2 0 0 1 23 27V29A2 2 0 0 1 21 31H17A2 2 0 0 1 15 29V27A2 2 0 0 1 17 25ZM29 25H33A2 2 0 0 1 35 27V29A2 2 0 0 1 33 31H29A2 2 0 0 1 27 29V27A2 2 0 0 1 29 25Z"
      />
      <path
        className="t1 a-pop"
        style={atraso('.16s')}
        d="M17 35H21A2 2 0 0 1 23 37V39A2 2 0 0 1 21 41H17A2 2 0 0 1 15 39V37A2 2 0 0 1 17 35ZM29 35H33A2 2 0 0 1 35 37V39A2 2 0 0 1 33 41H29A2 2 0 0 1 27 39V37A2 2 0 0 1 29 35Z"
      />
      <path
        className="t1 a-pop"
        style={atraso('.24s')}
        d="M23 45H27A3 3 0 0 1 30 48V55A3 3 0 0 1 27 58H23A3 3 0 0 1 20 55V48A3 3 0 0 1 23 45Z"
      />
    </Icone>
  );
}

export function IconeBanco(props: IconeProps) {
  const pilar = (x: number) =>
    `M${x + 2} 29H${x + 5}A2 2 0 0 1 ${x + 7} 31V43A2 2 0 0 1 ${x + 5} 45H${x + 2}A2 2 0 0 1 ${x} 43V31A2 2 0 0 1 ${x + 2} 29Z`;
  return (
    <Icone nome="banco" {...props}>
      <g className="a-rise">
        <path className="t1 s1" strokeWidth="3.5" strokeLinejoin="round" d="M32 5L57 18V21H7V18Z" />
        <path className="t3" d="M28.8 14A3.2 3.2 0 1 0 35.2 14A3.2 3.2 0 1 0 28.8 14Z" />
      </g>
      <path
        className="t2"
        d="M11 24H53A2 2 0 0 1 55 26A2 2 0 0 1 53 28H11A2 2 0 0 1 9 26A2 2 0 0 1 11 24Z"
      />
      {[11.25, 22.75, 34.25, 45.75].map((x, i) => (
        <path key={x} className="t3 a-squash" style={atraso(`${i * 0.05}s`)} d={pilar(x)} />
      ))}
      <path
        className="t2"
        d="M10.5 46H53.5A2.5 2.5 0 0 1 56 48.5A2.5 2.5 0 0 1 53.5 51H10.5A2.5 2.5 0 0 1 8 48.5A2.5 2.5 0 0 1 10.5 46Z"
      />
      <path
        className="t1"
        d="M8 51H56A4 4 0 0 1 60 55A4 4 0 0 1 56 59H8A4 4 0 0 1 4 55A4 4 0 0 1 8 51Z"
      />
    </Icone>
  );
}

export function IconeChave(props: IconeProps) {
  return (
    <Icone nome="chave" {...props}>
      <g className="a-turn">
        <path className="s2" fill="none" strokeWidth="8" strokeLinecap="round" d="M30 30L54 54" />
        <path
          className="s2"
          fill="none"
          strokeWidth="7"
          strokeLinecap="round"
          d="M43 43L49 37M50.5 50.5L55 46"
        />
        <path
          className="t1"
          fillRule="evenodd"
          d="M7 22A15 15 0 1 0 37 22A15 15 0 1 0 7 22ZM11.8 17A5.2 5.2 0 1 0 22.2 17A5.2 5.2 0 1 0 11.8 17Z"
        />
        <path
          className="s3"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          d="M12 25a10.5 10.5 0 0 0 10 8"
        />
      </g>
    </Icone>
  );
}

export function IconeEscudo(props: IconeProps) {
  return (
    <Icone nome="escudo" {...props}>
      <g className="a-pop">
        <path
          className="t2 s2"
          strokeWidth="3"
          strokeLinejoin="round"
          d="M32 5L54 13V29C54 44 45 53 32 59C19 53 10 44 10 29V13Z"
        />
        <path
          className="t1 s1"
          strokeWidth="3"
          strokeLinejoin="round"
          d="M32 5L10 13V29C10 44 19 53 32 59Z"
        />
      </g>
      <path
        className="s4 a-draw"
        fill="none"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={atraso('.12s')}
        pathLength="1"
        strokeDasharray="1"
        d="M21 31L29 39L43 23"
      />
    </Icone>
  );
}

export function IconeSair(props: IconeProps) {
  return (
    <Icone nome="sair" {...props}>
      <path
        className="t3"
        d="M14 6H30A6 6 0 0 1 36 12V52A6 6 0 0 1 30 58H14A6 6 0 0 1 8 52V12A6 6 0 0 1 14 6Z"
      />
      <path
        className="t2"
        d="M17 11H27A4 4 0 0 1 31 15V21A4 4 0 0 1 27 25H17A4 4 0 0 1 13 21V15A4 4 0 0 1 17 11ZM17 41H27A4 4 0 0 1 31 45V49A4 4 0 0 1 27 53H17A4 4 0 0 1 13 49V45A4 4 0 0 1 17 41Z"
      />
      <path
        className="t1 s1 a-out"
        strokeWidth="4"
        strokeLinejoin="round"
        d="M22 27H42V18L58 32L42 46V37H22Z"
      />
    </Icone>
  );
}

// Espelho do IconeSair: a porta fica à direita e a seta entra nela.
export function IconeEntrar(props: IconeProps) {
  return (
    <Icone nome="entrar" {...props}>
      <path
        className="t3"
        d="M34 6H50A6 6 0 0 1 56 12V52A6 6 0 0 1 50 58H34A6 6 0 0 1 28 52V12A6 6 0 0 1 34 6Z"
      />
      <path
        className="t2"
        d="M37 11H47A4 4 0 0 1 51 15V21A4 4 0 0 1 47 25H37A4 4 0 0 1 33 21V15A4 4 0 0 1 37 11ZM37 41H47A4 4 0 0 1 51 45V49A4 4 0 0 1 47 53H37A4 4 0 0 1 33 49V45A4 4 0 0 1 37 41Z"
      />
      <path
        className="t1 s1 a-nudge"
        strokeWidth="4"
        strokeLinejoin="round"
        d="M6 27H26V18L42 32L26 46V37H6Z"
      />
    </Icone>
  );
}

export function IconeEmail(props: IconeProps) {
  // Ids de clipPath precisam ser únicos por instância e válidos dentro de url(#...).
  const id = 'ic' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const envelope =
    'M14 14H50A8 8 0 0 1 58 22V42A8 8 0 0 1 50 50H14A8 8 0 0 1 6 42V22A8 8 0 0 1 14 14Z';
  return (
    <Icone nome="email" {...props}>
      <defs>
        <clipPath id={id}>
          <path d={envelope} />
        </clipPath>
      </defs>
      <path
        className="t2 s2 a-flapo"
        strokeWidth="3"
        strokeLinejoin="round"
        opacity="0"
        d="M8 15.5L32 1L56 15.5Z"
      />
      <path className="t2" d={envelope} />
      <g className="a-letter">
        <path
          className="t4"
          d="M17 19H47A4 4 0 0 1 51 23V41A4 4 0 0 1 47 45H17A4 4 0 0 1 13 41V23A4 4 0 0 1 17 19Z"
        />
        <path
          className="t3"
          d="M20.5 25H35.5A1.5 1.5 0 0 1 35.5 28H20.5A1.5 1.5 0 0 1 20.5 25ZM20.5 31H41.5A1.5 1.5 0 0 1 41.5 34H20.5A1.5 1.5 0 0 1 20.5 31Z"
        />
      </g>
      <g clipPath={`url(#${id})`}>
        <path className="t3" d="M6 22L32 41L58 22V50H6Z" />
        <path className="t2" d="M6 24L29 41L6 54ZM58 24L35 41L58 54Z" />
      </g>
      <path
        className="t1 a-flapc"
        d="M6 22a8 8 0 0 1 8-8H50a8 8 0 0 1 8 8L36 38.5Q32 41.5 28 38.5Z"
      />
    </Icone>
  );
}

export function IconeCelular(props: IconeProps) {
  return (
    <Icone nome="celular" {...props}>
      <path
        className="t1"
        d="M23 4H41A8 8 0 0 1 49 12V52A8 8 0 0 1 41 60H23A8 8 0 0 1 15 52V12A8 8 0 0 1 23 4Z"
      />
      <path
        className="t3"
        d="M23 10H41A3.5 3.5 0 0 1 44.5 13.5V46.5A3.5 3.5 0 0 1 41 50H23A3.5 3.5 0 0 1 19.5 46.5V13.5A3.5 3.5 0 0 1 23 10Z"
      />
      <path
        className="t2 a-pop"
        d="M26.5 15H37.5A2.5 2.5 0 0 1 40 17.5V20.5A2.5 2.5 0 0 1 37.5 23H26.5A2.5 2.5 0 0 1 24 20.5V17.5A2.5 2.5 0 0 1 26.5 15Z"
      />
      <path
        className="t2"
        d="M26.5 27H31.5A2.5 2.5 0 0 1 31.5 32H26.5A2.5 2.5 0 0 1 26.5 27ZM26.5 36H37.5A2.5 2.5 0 0 1 37.5 41H26.5A2.5 2.5 0 0 1 26.5 36Z"
      />
      <path
        className="t4"
        d="M28.5 53.5H35.5A1.5 1.5 0 0 1 35.5 56.5H28.5A1.5 1.5 0 0 1 28.5 53.5Z"
      />
    </Icone>
  );
}

export function IconeDigital(props: IconeProps) {
  const traco = {
    fill: 'none',
    strokeWidth: 5,
    strokeLinecap: 'round',
    pathLength: 1,
    strokeDasharray: 1,
  } as const;
  return (
    <Icone nome="digital" {...props}>
      <path className="s3 a-draw" {...traco} d="M16 13A26 26 0 0 1 48 13" />
      <path
        className="s3 a-draw"
        {...traco}
        style={atraso('.05s')}
        d="M10 40V31A22 22 0 0 1 54 31V35"
      />
      <path
        className="s2 a-draw"
        {...traco}
        style={atraso('.1s')}
        d="M19 51V31A13 13 0 0 1 45 31V43"
      />
      <path
        className="s1 a-draw"
        {...traco}
        style={atraso('.15s')}
        d="M28 58C30.5 51 32 43 32 31"
      />
      <path
        className="s1 a-draw"
        {...traco}
        style={atraso('.2s')}
        d="M43 50C42 54 40.5 56.5 39 58"
      />
    </Icone>
  );
}

export function IconeAtualizar(props: IconeProps) {
  return (
    <Icone nome="atualizar" {...props}>
      {/* Duas setas em arco, uma clara e uma forte, como o IconeTroca. A clara usa opacidade no
          grupo, e não t2: no botão primário o t2 é translúcido e a ponta marcaria o arco. */}
      <g className="a-spin">
        <g opacity="0.6">
          <path
            className="s1"
            fill="none"
            strokeWidth="6.5"
            strokeLinecap="round"
            d="M52 32A20 20 0 0 1 17.9 46.1"
          />
          <path
            className="t1 s1"
            strokeWidth="3"
            strokeLinejoin="round"
            d="M11 40.5L12 52L23.5 41Z"
          />
        </g>
        <path
          className="s1"
          fill="none"
          strokeWidth="6.5"
          strokeLinecap="round"
          d="M12 32A20 20 0 0 1 46.1 17.9"
        />
        <path
          className="t1 s1"
          strokeWidth="3"
          strokeLinejoin="round"
          d="M53 23.5L52 12L40.5 23Z"
        />
      </g>
    </Icone>
  );
}

export function IconeLinkExterno(props: IconeProps) {
  return (
    <Icone nome="link-externo" {...props}>
      <path
        className="t3"
        d="M15 14H33V22H18V48H42V33H50V49A7 7 0 0 1 43 56H15A7 7 0 0 1 8 49V21A7 7 0 0 1 15 14Z"
      />
      <g className="a-dart">
        <path className="s1" fill="none" strokeWidth="7" strokeLinecap="round" d="M26 38L48 16" />
        <path className="t1 s1" strokeWidth="4" strokeLinejoin="round" d="M38 8H56V26Z" />
      </g>
    </Icone>
  );
}

// Família de círculos de status (o mesmo anel claro + disco do mypockt).
function IconeCirculoStatus({
  nome,
  children,
  ...props
}: IconeProps & { nome: string; children?: ReactNode }) {
  return (
    <Icone nome={nome} {...props}>
      <path
        className="t3 a-ring"
        style={atraso('.05s')}
        d="M5 32A27 27 0 1 0 59 32A27 27 0 1 0 5 32Z"
      />
      <path className="t1 a-pop" d="M11 32A21 21 0 1 0 53 32A21 21 0 1 0 11 32Z" />
      {children}
    </Icone>
  );
}

export function IconeAprovado(props: IconeProps) {
  return (
    <IconeCirculoStatus nome="aprovado" {...props}>
      <path
        className="s4 a-draw"
        fill="none"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={atraso('.12s')}
        pathLength="1"
        strokeDasharray="1"
        d="M22 32.5L29 39.5L42.5 25"
      />
    </IconeCirculoStatus>
  );
}

export function IconeReprovado(props: IconeProps) {
  return (
    <IconeCirculoStatus nome="reprovado" {...props}>
      <path
        className="s4"
        fill="none"
        strokeWidth="6.5"
        strokeLinecap="round"
        d="M24 24L40 40M40 24L24 40"
      />
    </IconeCirculoStatus>
  );
}

export function IconeFechar(props: IconeProps) {
  return (
    <Icone nome="fechar" {...props}>
      <path className="t4 a-pop" d="M8 32A24 24 0 1 0 56 32A24 24 0 1 0 8 32Z" />
      <path
        className="s1"
        fill="none"
        strokeWidth="6.5"
        strokeLinecap="round"
        d="M23 23L41 41M41 23L23 41"
      />
    </Icone>
  );
}

export function IconeAlerta(props: IconeProps) {
  return (
    <IconeCirculoStatus nome="alerta" {...props}>
      <path className="s4" fill="none" strokeWidth="6.5" strokeLinecap="round" d="M32 21V34" />
      <path className="t4" d="M28.5 43A3.5 3.5 0 1 0 35.5 43A3.5 3.5 0 1 0 28.5 43Z" />
    </IconeCirculoStatus>
  );
}

export function IconeRelogio(props: IconeProps) {
  return (
    <IconeCirculoStatus nome="relogio" {...props}>
      <path
        className="s4"
        fill="none"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M32 20V32L40 37"
      />
    </IconeCirculoStatus>
  );
}

// Etapa ainda não iniciada: só o anel, sem o disco cheio.
export function IconeCirculo(props: IconeProps) {
  return (
    <Icone nome="circulo" {...props}>
      <path className="t3" d="M5 32A27 27 0 1 0 59 32A27 27 0 1 0 5 32Z" />
      <path className="t4" d="M13 32A19 19 0 1 0 51 32A19 19 0 1 0 13 32Z" />
    </Icone>
  );
}

// Geometria do UsersIcon do mypockt.
export function IconeSocios(props: IconeProps) {
  return (
    <Icone nome="socios" {...props}>
      <g className="a-rise" style={atraso('.1s')}>
        <path className="t2" d="M35 18A8 8 0 1 0 51 18A8 8 0 1 0 35 18Z" />
        <path
          className="t2"
          d="M38 32.5C40 31.5 41.5 31.3 43 31.3C52 31.3 58 36.5 58 44.5a4 4 0 0 1-4 4H46C46 40 43 35 38 32.5Z"
        />
      </g>
      <g className="a-rise">
        <path className="t1" d="M13.5 20A10.5 10.5 0 1 0 34.5 20A10.5 10.5 0 1 0 13.5 20Z" />
        <path
          className="t1"
          d="M6 52C6 41.5 14 35.5 24 35.5C34 35.5 42 41.5 42 52a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5Z"
        />
        <path className="t4" d="M17.6 17A2.4 2.4 0 1 0 22.4 17A2.4 2.4 0 1 0 17.6 17Z" />
      </g>
    </Icone>
  );
}

// Prova de vida: rosto dentro dos cantos de leitura, os mesmos da logo.
export function IconeRosto(props: IconeProps) {
  return (
    <Icone nome="rosto" {...props}>
      <path
        className="s2 a-ring"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        d="M7 20V14A7 7 0 0 1 14 7H20M44 7H50A7 7 0 0 1 57 14V20M57 44V50A7 7 0 0 1 50 57H44M20 57H14A7 7 0 0 1 7 50V44"
      />
      <g className="a-pop" style={atraso('.08s')}>
        <path className="t1" d="M16 32A16 16 0 1 0 48 32A16 16 0 1 0 16 32Z" />
        <path
          className="t4"
          d="M24.3 29A2.4 2.4 0 1 0 29.1 29A2.4 2.4 0 1 0 24.3 29ZM34.9 29A2.4 2.4 0 1 0 39.7 29A2.4 2.4 0 1 0 34.9 29Z"
        />
        <path
          className="s4"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          d="M26 37Q32 42 38 37"
        />
      </g>
    </Icone>
  );
}

// Troca de conta; geometria do ArrowLeftRightIcon do mypockt.
export function IconeTroca(props: IconeProps) {
  return (
    <Icone nome="troca" {...props}>
      <path
        className="t1 s1 a-nudge"
        strokeWidth="4"
        strokeLinejoin="round"
        style={{ '--x': '6px' } as CSSProperties}
        d="M8 15H38V8L57 19.5L38 31V24H8Z"
      />
      <path
        className="t2 s2 a-nudge"
        strokeWidth="4"
        strokeLinejoin="round"
        style={{ '--x': '-6px', '--d': '.08s' } as CSSProperties}
        d="M56 40H26V33L7 44.5L26 56V49H56Z"
      />
    </Icone>
  );
}

export function IconeCarteira(props: IconeProps) {
  return (
    <Icone nome="carteira" {...props}>
      <path className="t3 a-rise" d="M15 8H43A5 5 0 0 1 48 13V24H10V13A5 5 0 0 1 15 8Z" />
      <path
        className="t1"
        d="M14 18H50A8 8 0 0 1 58 26V50A8 8 0 0 1 50 58H14A8 8 0 0 1 6 50V26A8 8 0 0 1 14 18Z"
      />
      <path className="t2" d="M42 30H58V46H42A8 8 0 0 1 42 30Z" />
      <path className="t4 a-pop" d="M39.5 38A3.5 3.5 0 1 0 46.5 38A3.5 3.5 0 1 0 39.5 38Z" />
    </Icone>
  );
}

export function IconeTrilha(props: IconeProps) {
  return (
    <Icone nome="trilha" {...props}>
      <path
        className="t3"
        d="M17 5H47A9 9 0 0 1 56 14V50A9 9 0 0 1 47 59H17A9 9 0 0 1 8 50V14A9 9 0 0 1 17 5Z"
      />
      <path className="s2" fill="none" strokeWidth="3" d="M20 20V44" />
      {[18, 32, 46].map((y, i) => (
        <g key={y} className="a-pop" style={atraso(`${i * 0.08}s`)}>
          <path className="t1" d={`M15 ${y}A5 5 0 1 0 25 ${y}A5 5 0 1 0 15 ${y}Z`} />
          <path
            className="t4"
            d={`M32.5 ${y - 2.5}H${46 - i * 3}A2.5 2.5 0 0 1 ${46 - i * 3} ${y + 2.5}H32.5A2.5 2.5 0 0 1 32.5 ${y - 2.5}Z`}
          />
        </g>
      ))}
    </Icone>
  );
}

export function IconeSetaBaixo(props: IconeProps) {
  return (
    <Icone nome="seta-baixo" {...props}>
      <g className="a-sink">
        <path className="t2" d="M26 11V30H38V11A6 6 0 0 0 26 11Z" />
        <path
          className="t1 s1"
          strokeWidth="4"
          strokeLinejoin="round"
          d="M26 28V36H13L32 57L51 36H38V28Z"
        />
      </g>
    </Icone>
  );
}

export function IconeMenu(props: IconeProps) {
  return (
    <Icone nome="menu" {...props}>
      <path className="t1" d="M10 13H54A4 4 0 0 1 54 21H10A4 4 0 0 1 10 13Z" />
      <path className="t2" d="M10 28H54A4 4 0 0 1 54 36H10A4 4 0 0 1 10 28Z" />
      <path className="t1" d="M10 43H54A4 4 0 0 1 54 51H10A4 4 0 0 1 10 43Z" />
    </Icone>
  );
}
