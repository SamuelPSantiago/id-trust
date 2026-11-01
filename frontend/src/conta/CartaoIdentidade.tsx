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

  // 4. Render
  return (
    <div className="bg-card border-border-subtle relative overflow-hidden rounded-2xl border p-6 shadow-xs">
      <LogoIcone className="text-brand/10 pointer-events-none absolute -top-6 -right-6 size-40" />
      <div className="relative grid gap-5">
        <div className="grid gap-2">
          <SeloVerificado status={cadastro.status} />
          <h2 className="text-2xl font-bold tracking-tight">{cadastro.razao_social}</h2>
          <p className="text-muted-foreground font-mono text-sm tabular-nums">
            CNPJ {formatarCnpj(cadastro.cnpj)}
          </p>
        </div>
        <div className="grid gap-1">
          <p className="text-muted-foreground text-xs font-medium">ID trust</p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="bg-muted rounded-md px-2 py-1 font-mono text-sm break-all">
              {cadastro.id}
            </code>
            <Button variant="outline" size="sm" onClick={handleCopiar}>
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
    </div>
  );
}
