import { Link, Outlet } from 'react-router';
import { Inbox } from 'lucide-react';
import { Cabecalho } from '../compartilhado/Cabecalho';
import { Button } from '../compartilhado/ui/button';

export function LayoutFornecedor() {
  return (
    <>
      <Cabecalho secao="Portal do fornecedor">
        <Button asChild variant="ghost" size="sm">
          <Link to="/caixa-de-saida">
            <Inbox />
            Caixa de saída
          </Link>
        </Button>
      </Cabecalho>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Outlet />
      </main>
    </>
  );
}
