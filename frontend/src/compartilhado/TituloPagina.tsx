// Cabeçalho das páginas do painel: título leve, como as seções do glina.tech.
export function TituloPagina({ titulo }: { titulo: string }) {
  return (
    <header>
      <h1 className="text-[clamp(24px,2.2vw,30px)] leading-[1.12] font-normal tracking-[-0.03em]">
        {titulo}
      </h1>
    </header>
  );
}
