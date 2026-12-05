import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router';
import { Logo } from '../compartilhado/Logo';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { cn } from '../compartilhado/ui/utils';
import { useSair, useSessaoRepresentante } from './useAcesso';
import { useCadastroEmAndamento } from './useCadastroIdentidade';
import { useDemo } from './useDemo';

// Numeração em serifa, como as seções do glina.tech (01 · The partner).
interface ItemNavegacao {
  para: string;
  rotulo: string;
  numero: string;
  fim?: boolean;
}

const NAVEGACAO: ItemNavegacao[] = [
  { para: '/painel', rotulo: 'Início', numero: '01', fim: true },
  { para: '/painel/identidade', rotulo: 'Identidade', numero: '02' },
  { para: '/painel/validar', rotulo: 'Validar', numero: '03' },
  { para: '/painel/integracoes', rotulo: 'Integrações', numero: '04' },
  { para: '/painel/canais', rotulo: 'Canais oficiais', numero: '05' },
  { para: '/painel/laboratorio', rotulo: 'Laboratório', numero: '06' },
];

// Só no modo de demonstração.
const ITEM_ROTEIRO: ItemNavegacao = {
  para: '/painel/roteiro',
  rotulo: 'Roteiro de teste',
  numero: '07',
};

// Sidebar em carvão, fixa no desktop e deslizante no celular; menu só em texto, como o do glina.tech.
export function LayoutPainel() {
  // 1. Hooks
  const navigate = useNavigate();
  const sessao = useSessaoRepresentante();
  const cadastro = useCadastroEmAndamento();
  const sair = useSair();
  const demo = useDemo().data;
  const [menuAberto, setMenuAberto] = useState(false);

  // 2. Handlers
  function handleSair() {
    sair.mutate(undefined, { onSuccess: () => void navigate('/') });
  }

  // 3. Guardas: o painel é só da empresa logada e com a identidade ativa.
  if (sessao.isPending || cadastro.isPending)
    return <p className="text-muted-foreground p-10 text-center">Carregando…</p>;
  if (sessao.error || cadastro.error)
    return (
      <div className="mx-auto max-w-md p-10">
        <MensagemErro erro={sessao.error ?? cadastro.error} />
      </div>
    );
  if (!sessao.data) return <Navigate to="/entrar" replace />;
  if (cadastro.data?.status !== 'ativa') return <Navigate to="/cadastro" replace />;

  const { razao_social } = sessao.data;

  // 4. Render
  return (
    <div className="bg-background min-h-screen">
      <header className="bg-sidebar border-sidebar-border text-sidebar-foreground sticky top-0 z-40 flex h-14 items-center justify-between border-b px-5 lg:hidden">
        <Link to="/painel" className="flex items-center">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setMenuAberto(!menuAberto)}
          className="glina-rotulo text-sidebar-muted hover:text-sidebar-foreground transition-colors"
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
        >
          Menu
        </button>
      </header>

      {menuAberto && (
        <div
          className="fixed inset-0 z-[42] bg-black/50 lg:hidden"
          onClick={() => setMenuAberto(false)}
        />
      )}

      <aside
        className={cn(
          'bg-sidebar text-sidebar-foreground fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-transform duration-200 ease-out lg:translate-x-0',
          menuAberto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-20 shrink-0 items-center px-7">
          <Link to="/painel">
            <Logo />
          </Link>
        </div>

        <nav className="mt-6flex min-h-0 flex-1 flex-col overflow-y-auto px-4">
          {(demo ? [...NAVEGACAO, ITEM_ROTEIRO] : NAVEGACAO).map((item) => (
            <NavLink
              key={item.para}
              to={item.para}
              end={item.fim}
              onClick={() => setMenuAberto(false)}
              className={({ isActive }) =>
                cn(
                  'glina-rotulo flex items-center gap-4 border-l px-3 py-3.5 transition-colors',
                  isActive
                    ? 'border-brand text-sidebar-foreground'
                    : 'text-sidebar-muted hover:text-sidebar-foreground border-transparent',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'font-[Newsreader,Georgia,serif] text-[12px] tracking-[0.12em]',
                      isActive ? 'text-brand' : 'text-sidebar-muted/60',
                    )}
                  >
                    {item.numero}
                  </span>
                  {item.rotulo}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-sidebar-border mx-7 mb-7 grid gap-4 border-t pt-6">
          <p className="text-sidebar-muted truncate text-xs leading-relaxed" title={razao_social}>
            <span className="glina-serifa-sm text-brand mb-2 block">Empresa</span>
            {razao_social}
          </p>
          <button
            type="button"
            onClick={handleSair}
            disabled={sair.isPending}
            className="glina-rotulo text-sidebar-muted hover:text-sidebar-foreground w-fit transition-colors disabled:opacity-50"
          >
            Sair
          </button>
        </div>
      </aside>

      <main className="min-h-[calc(100vh-3.5rem)] overflow-x-hidden lg:ml-64 lg:min-h-screen">
        <div className="mx-auto max-w-6xl px-[clamp(20px,4vw,56px)] py-[clamp(32px,5vw,64px)]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
