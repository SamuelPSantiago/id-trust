import { mensagemDoErro } from './api';

export function MensagemErro({ erro }: { erro: unknown }) {
  return (
    <p role="alert" className="mensagem-erro">
      {mensagemDoErro(erro)}
    </p>
  );
}
