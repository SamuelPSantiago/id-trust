import { CircleAlert } from 'lucide-react';
import { mensagemDoErro } from './api';
import { Alert, AlertDescription } from './ui/alert';

export function MensagemErro({ erro, children }: { erro: unknown; children?: string }) {
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription>
        <p>{mensagemDoErro(erro)}</p>
        {children && <p>{children}</p>}
      </AlertDescription>
    </Alert>
  );
}
