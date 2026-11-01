import { IconeEscudo } from './icones/icones';
import { cn } from './ui/utils';

// Declarado aqui para que compartilhado/ não dependa de fornecedor/ (o pagador também usa o selo).
export type StatusIdentidade = 'em_verificacao' | 'ativa' | 'em_revisao' | 'suspensa';

interface Props {
  status: StatusIdentidade;
  className?: string;
}

export function SeloVerificado({ status, className }: Props) {
  if (status !== 'ativa') return null;

  return (
    <span
      title="Todas as camadas de verificação foram aprovadas"
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800',
        className,
      )}
    >
      <IconeEscudo className="icone-sucesso size-3.5" aria-hidden />
      Verificado pelo Id Trust
    </span>
  );
}
