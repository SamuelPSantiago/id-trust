import { Link } from 'react-router';
import { IconeSetaDireita } from '../compartilhado/icones/IconesLinha';
import { LinaDica } from '../compartilhado/Lina';
import { TituloPagina } from '../compartilhado/TituloPagina';

// Linhas numeradas com filete no topo, como a lista "01 · The partner" do glina.tech.
const ATALHOS = [
  {
    para: '/painel/identidade',
    rotulo: 'Identidade',
    titulo: 'Verificações e dados',
    texto: 'Confira cada camada aprovada, a fonte e quando foi verificada.',
  },
  {
    para: '/painel/integracoes',
    rotulo: 'Integrações',
    titulo: 'Conecte o seu sistema',
    texto: 'Leve a sua identidade à API, ao ERP e ao CRM da empresa.',
  },
];

export function InicioPainel() {
  // 4. Render
  return (
    <div className="grid gap-12">
      <TituloPagina numero="01" titulo="Início" />
      <LinaDica>
        Por aqui você acompanha a identidade da empresa e leva a verificação para os seus sistemas.
      </LinaDica>
      <div className="grid">
        {ATALHOS.map(({ para, rotulo, titulo, texto }, i) => (
          <Link
            key={para}
            to={para}
            className="group border-border flex flex-col gap-4 border-t pt-7 pb-8"
          >
            <span className="glina-serifa-sm text-[#a0805a]">
              0{i + 1} · {rotulo}
            </span>
            <span className="max-w-[26ch] text-[21px] leading-snug tracking-[-0.018em]">
              {titulo}
            </span>
            <span className="text-muted-foreground text-[14.5px] leading-relaxed">{texto}</span>
            <span className="glina-rotulo text-foreground mt-2 inline-flex items-center gap-2">
              Abrir
              <IconeSetaDireita className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
