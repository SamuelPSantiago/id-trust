// Cabeçalho das páginas do painel: título leve, como as seções do glina.tech.
export function TituloPagina({ titulo }: { titulo: string }) {
  return (
    <header>
      <h1 className="text-[clamp(32px,3.2vw,42px)] leading-[1.12] font-normal tracking-[-0.03em]">
        {titulo}
      </h1>
    </header>
  );
}
