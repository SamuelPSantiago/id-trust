import { cn } from './ui/utils';

// Moldura herda a cor do texto e o check usa o ciano da marca; o mesmo desenho está em public/favicon.svg.
export function LogoIcone({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={className}>
      <path
        d="M6 30V16a10 10 0 0 1 10-10h14M70 6h14a10 10 0 0 1 10 10v14M94 70v14a10 10 0 0 1-10 10H70M30 94H16a10 10 0 0 1-10-10V70"
        stroke="currentColor"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M28 50l15 15 29-30"
        className="stroke-brand"
        strokeWidth="11"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="ID trust"
      className={cn(
        'inline-flex items-center gap-2 text-lg leading-none tracking-tight',
        className,
      )}
    >
      <LogoIcone className="size-[1.25em]" />
      <span aria-hidden="true">
        <span className="font-extrabold">ID</span> <span className="font-medium">trust</span>
      </span>
    </span>
  );
}
