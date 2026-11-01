import { Link, Outlet, useNavigate } from 'react-router';
import { Inbox, LogIn, LogOut } from 'lucide-react';
import { Cabecalho } from '../compartilhado/Cabecalho';
import { Button } from '../compartilhado/ui/button';
import { useSair, useSessaoRepresentante } from './useAcesso';

export function LayoutFornecedor() {
  // 1. Hooks
  const navigate = useNavigate();
  const { data: sessao } = useSessaoRepresentante();
  const sair = useSair();

  // 2. Handlers
  function handleSair() {
    sair.mutate(undefined, { onSuccess: () => void navigate('/fornecedor') });
  }

  // 4. Render
  return (
    <>
      <Cabecalho secao="Portal do fornecedor">
        <Button asChild variant="ghost" size="sm">
          <Link to="/caixa-de-saida">
            <Inbox />
            Caixa de saída
          </Link>
        </Button>
        {sessao ? (
          <>
            <span className="px-2 text-sm font-medium">{sessao.razao_social}</span>
            <Button variant="outline" size="sm" onClick={handleSair} disabled={sair.isPending}>
              <LogOut />
              Sair
            </Button>
          </>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link to="/fornecedor/entrar">
              <LogIn />
              Entrar
            </Link>
          </Button>
        )}
      </Cabecalho>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Outlet />
      </main>
    </>
  );
}
