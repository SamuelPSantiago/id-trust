import { Link, Outlet, useNavigate } from 'react-router';
import { IconeEntrar, IconeSair } from '../compartilhado/icones/icones';
import { Cabecalho } from '../compartilhado/Cabecalho';
import { Button } from '../compartilhado/ui/button';
import { useSair } from '../fornecedor/useAcesso';
import { useSessaoPagador } from './useAcessoPagador';

export function LayoutPagador() {
  // 1. Hooks
  const navigate = useNavigate();
  const { data: sessao } = useSessaoPagador();
  const sair = useSair();

  // 2. Handlers
  function handleSair() {
    sair.mutate(undefined, { onSuccess: () => void navigate('/pagador') });
  }

  // 4. Render
  return (
    <>
      <Cabecalho secao="Painel do pagador">
        {sessao ? (
          <>
            <span className="px-2 text-sm font-medium">{sessao.nome}</span>
            <Button variant="outline" size="sm" onClick={handleSair} disabled={sair.isPending}>
              <IconeSair />
              Sair
            </Button>
          </>
        ) : (
          <Button asChild variant="ghost" size="sm">
            <Link to="/pagador/entrar">
              <IconeEntrar />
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
