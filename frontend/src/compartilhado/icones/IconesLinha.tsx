import type { ReactNode, SVGProps } from 'react';

// Ícones de traço fino da landing (grade 24, traço 1,6, pontas redondas). Herdam a cor do texto.
export type IconeLinhaProps = Omit<SVGProps<SVGSVGElement>, 'children'>;

const linha = (desenho: ReactNode) =>
  function IconeLinha(props: IconeLinhaProps) {
    return (
      <svg
        viewBox="0 0 24 24"
        width={24}
        height={24}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        {...props}
      >
        {desenho}
      </svg>
    );
  };

export const IconeEmpresa = linha(
  <>
    <rect x="5" y="3" width="14" height="18" rx="1.5" />
    <path d="M9 7.5h2M13 7.5h2M9 11.5h2M13 11.5h2M10 21v-4h4v4" />
  </>,
);

export const IconeSocios = linha(
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5" />
    <circle cx="17" cy="9.5" r="2.2" />
    <path d="M16.5 14.2c2.6.2 4.5 2 4.5 4.8" />
  </>,
);

export const IconeRosto = linha(
  <>
    <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
    <path d="M9.5 10v1M14.5 10v1M9 14.5c1 1 2 1.4 3 1.4s2-.4 3-1.4" />
  </>,
);

export const IconeCarteira = linha(
  <>
    <rect x="3" y="7" width="18" height="12" rx="2.5" />
    <path d="M3 10.5V6.5A2.5 2.5 0 0 1 5.5 4H17" />
    <circle cx="16.5" cy="13" r=".6" fill="currentColor" />
  </>,
);

export const IconeDigital = linha(
  <>
    <path d="M6 11a6 6 0 0 1 12 0v1.5M9 20c.5-1.5 1-3 1-5.5a2 2 0 0 1 4 0c0 3 .5 5 1.5 6.5M6 14.5c0 2-.4 3.6-1.2 5" />
  </>,
);

export const IconeCelular = linha(
  <>
    <rect x="7" y="3" width="10" height="18" rx="2.5" />
    <path d="M11 18h2" />
  </>,
);

export const IconeEscudo = linha(
  <>
    <path d="M12 3l7 3v5.5c0 4.3-2.9 7.6-7 9.5-4.1-1.9-7-5.2-7-9.5V6z" />
    <path d="M9 12l2.2 2.2L15.5 10" />
  </>,
);

export const IconeTrilha = linha(
  <>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </>,
);

export const IconeAlerta = linha(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5" />
    <circle cx="12" cy="16" r=".6" fill="currentColor" />
  </>,
);

export const IconeAprovado = linha(
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.2 12.3l2.6 2.6 5-5.4" />
  </>,
);

export const IconeCirculo = linha(<circle cx="12" cy="12" r="9" />);

export const IconeBanco = linha(
  <>
    <path d="M3 9.5L12 4l9 5.5zM5.5 11v6M10 11v6M14 11v6M18.5 11v6M3.5 20h17" />
  </>,
);

export const IconeEmail = linha(
  <>
    <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
    <path d="M4 7.5l8 6 8-6" />
  </>,
);

export const IconeSetaDireita = linha(<path d="M5 12h14M13 6l6 6-6 6" />);

export const IconeSetaBaixo = linha(<path d="M12 5v14M6 13l6 6 6-6" />);
