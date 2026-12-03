import { useState } from 'react';
import { LogoIcone } from '../compartilhado/Logo';
import { SeloVerificado } from '../compartilhado/SeloVerificado';
import { Button } from '../compartilhado/ui/button';
import type { CadastroIdentidade } from './useCadastroIdentidade';

function formatarCnpj(cnpj: string): string {
  return cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
}

interface Props {
  cadastro: CadastroIdentidade;
  ativadaEm?: string | null;
}

// A "ID" da empresa: o que um pagador precisa para vincular o fornecedor.
export function CartaoIdentidade({ cadastro, ativadaEm }: Props) {
  // 1. Hooks
  const [copiado, setCopiado] = useState(false);

  // 2. Handlers
  function handleCopiar() {
    void navigator.clipboard.writeText(cadastro.id).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  }

  // 4. Render: faixa em carvão, como a seção escura do glina.tech.
  return (
    <section className="glina-claro relative overflow-hidden rounded-lg bg-[#2c2924] px-[clamp(24px,4vw,48px)] py-[clamp(32px,4vw,48px)]">
      <LogoIcone className="pointer-events-none absolute -top-8 -right-8 size-48 text-[#f2efe7] opacity-[0.06]" />
      <div className="relative grid gap-10">
        <div className="grid gap-5">
          <SeloVerificado status={cadastro.status} />
          <h2 className="max-w-[24ch] text-[clamp(28px,3vw,38px)] leading-[1.15] font-normal tracking-[-0.028em]">
            {cadastro.razao_social}
          </h2>
          <p className="text-muted-foreground font-mono text-sm tabular-nums">
            CNPJ {formatarCnpj(cadastro.cnpj)}
          </p>
        </div>
        <div className="grid gap-3 border-t border-[#f2efe7]/15 pt-6">
          <p className="glina-serifa-sm text-muted-foreground">ID trust</p>
          <div className="flex flex-wrap items-center gap-4">
            <code className="font-mono text-sm break-all">{cadastro.id}</code>
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopiar}
              className="border-[#f2efe7]/30 text-[#f2efe7] hover:bg-[#f2efe7]/10 hover:text-[#f2efe7]"
            >
              {copiado ? 'Copiado' : 'Copiar'}
            </Button>
          </div>
          {ativadaEm && (
            <p className="text-muted-foreground text-xs">
              Ativa desde {new Date(ativadaEm).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
