import { IconeAlerta } from './icones/icones';
import { mensagemDoErro } from './api';
import { Alert, AlertDescription } from './ui/alert';

export function MensagemErro({ erro, children }: { erro: unknown; children?: string }) {
  return (
    <Alert variant="destructive">
      <IconeAlerta />
      <AlertDescription>
        <p>{mensagemDoErro(erro)}</p>
        {children && <p>{children}</p>}
      </AlertDescription>
    </Alert>
  );
}
