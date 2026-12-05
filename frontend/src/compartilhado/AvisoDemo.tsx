import { useState } from 'react';
import { useDemo } from '../conta/useDemo';
import { Button } from './ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from './ui/card';
import { Modal } from './ui/modal';

const REPOSITORIO = 'https://github.com/SamuelPSantiago/id-trust';

// Abre uma vez por carregamento, só com MODO_DEMO ligado no servidor.
export function AvisoDemo() {
  // 1. Hooks
  const demo = useDemo().data;
  const [fechado, setFechado] = useState(false);

  // 4. Render
  if (!demo || fechado) return null;
  return (
    <Modal rotulo="Modo de demonstração" onFechar={() => setFechado(true)}>
      <Card className="bg-background rounded-none border-t-0 px-6 pt-8 pb-6 shadow-xl sm:px-8">
        <CardHeader className="pr-10">
          <CardTitle className="text-xl">Você está no modo de demonstração</CardTitle>
          <CardDescription className="grid gap-3">
            <span>
              Os dados são de teste e os provedores são simulados. Em Entrar, as contas de
              demonstração abrem com um clique, e o código de confirmação aparece na tela.
            </span>
            <span>
              Depois de entrar, abra <strong className="text-foreground">Roteiro de teste</strong>{' '}
              na barra lateral: ele traz exemplos prontos para copiar e o resultado esperado de cada
              função.
            </span>
            <span>
              Para rodar em produção, clone o{' '}
              <a
                href={REPOSITORIO}
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                repositório no GitHub
              </a>{' '}
              e configure o <code className="font-mono">.env</code> a partir dele.
            </span>
          </CardDescription>
        </CardHeader>
        <CardFooter className="justify-end">
          <Button onClick={() => setFechado(true)}>Entendi</Button>
        </CardFooter>
      </Card>
    </Modal>
  );
}
