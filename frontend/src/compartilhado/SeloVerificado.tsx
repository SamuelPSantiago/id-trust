import { IconeEscudo } from './icones/IconesLinha';
import { cn } from './ui/utils';

// Declarado aqui para que compartilhado/ não dependa de conta/.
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
      className={cn('glina-serifa-sm text-brand inline-flex w-fit items-center gap-2', className)}
    >
      <IconeEscudo className="size-3.5" aria-hidden />
      Verificado pelo ID trust
    </span>
  );
}
