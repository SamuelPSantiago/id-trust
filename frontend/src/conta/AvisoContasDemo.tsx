import { useState } from 'react';
import { useNavigate } from 'react-router';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { BOTAO_TELA_CHEIA } from '../compartilhado/TelaCheia';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
import { Button } from '../compartilhado/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '../compartilhado/ui/card';
import { Modal } from '../compartilhado/ui/modal';
import { useEntrarComTotp } from './useAcesso';
import { STATUS_DEMO, useDemo } from './useDemo';

// Abre no Entrar e no Cadastro com MODO_DEMO; o botão reabre depois de fechado. Montado
// depois do AvisoDemo global, fica por baixo dele no top layer.
export function AvisoContasDemo({ pagina }: { pagina: 'entrar' | 'cadastro' }) {
  // 1. Hooks
  const navigate = useNavigate();
  const demo = useDemo().data;
  const entrarComTotp = useEntrarComTotp();
  const [aberto, setAberto] = useState(true);
  const [falha, setFalha] = useState(false);

  // 2. Handlers
  function handleEntrar(cnpj: string) {
    if (!demo) return;
    setFalha(false);
    entrarComTotp.mutate(
      { cnpj, codigo: demo.codigo },
      {
        onSuccess: (resultado) => {
          if (resultado.autenticado) void navigate('/painel');
          else setFalha(true);
        },
      },
    );
  }

  // 4. Render
  if (!demo || demo.contas.length === 0) return null;
  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setAberto(true)}
        className={BOTAO_TELA_CHEIA}
      >
        Ver contas de teste
      </Button>
      {aberto && (
        <Modal rotulo="Contas de teste" onFechar={() => setAberto(false)}>
          <Card className="bg-background rounded-none border-t-0 px-6 pt-8 pb-6 shadow-xl sm:px-8">
            <CardHeader className="pr-10">
              <CardTitle className="text-xl">Contas de teste</CardTitle>
              <CardDescription>
                {pagina === 'cadastro' &&
                  'Estes CNPJs já têm identidade criada, então o cadastro não os aceita de novo. '}
                Clique em uma conta para entrar, sem CNPJ nem app autenticador. Cada uma mostra uma
                situação diferente da verificação.
              </CardDescription>
            </CardHeader>
            <ul className="grid gap-2 px-6">
              {demo.contas.map((conta) => (
                <li key={conta.cnpj}>
                  <button
                    type="button"
                    onClick={() => handleEntrar(conta.cnpj)}
                    disabled={entrarComTotp.isPending}
                    className="border-border hover:bg-muted grid w-full gap-0.5 border px-4 py-3 text-left transition-colors disabled:opacity-60"
                  >
                    <span className="text-sm font-medium">{conta.razao_social}</span>
                    <span className="text-muted-foreground text-xs">
                      CNPJ {conta.cnpj} · {STATUS_DEMO[conta.status]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {(falha || entrarComTotp.error) && (
              <div className="px-6 pt-4">
                {falha ? (
                  <Alert variant="destructive">
                    <AlertDescription>
                      O código desta janela já foi usado. Tente de novo em alguns segundos.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <MensagemErro erro={entrarComTotp.error} />
                )}
              </div>
            )}
          </Card>
        </Modal>
      )}
    </>
  );
}
