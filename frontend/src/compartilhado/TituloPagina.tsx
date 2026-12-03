// Cabeçalho das páginas do painel: rótulo numerado em serifa e título leve, como as seções do glina.tech.
export function TituloPagina({ numero, titulo }: { numero: string; titulo: string }) {
  return (
    <header>
      <p className="glina-serifa text-[#a0805a]">{numero} · Painel</p>
      <h1 className="mt-5 text-[clamp(32px,3.2vw,42px)] leading-[1.12] font-normal tracking-[-0.03em]">
        {titulo}
      </h1>
    </header>
  );
}
