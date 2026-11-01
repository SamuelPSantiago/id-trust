import { useState, type ComponentType } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router';
import {
  IconeEmpresa,
  IconeEscudo,
  IconeMenu,
  IconeSair,
  IconeTroca,
  type IconeProps,
} from '../compartilhado/icones/icones';
import { Logo } from '../compartilhado/Logo';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { cn } from '../compartilhado/ui/utils';
import { useSair, useSessaoRepresentante } from './useAcesso';
import { useCadastroEmAndamento } from './useCadastroIdentidade';

type ItemNav =
  | { tipo: 'link'; para: string; rotulo: string; Icone: ComponentType<IconeProps>; fim?: boolean }
  | { tipo: 'grupo'; rotulo: string };

const NAVEGACAO: ItemNav[] = [
  { tipo: 'grupo', rotulo: 'Empresa' },
  { tipo: 'link', para: '/painel', rotulo: 'Início', Icone: IconeEmpresa, fim: true },
  { tipo: 'link', para: '/painel/identidade', rotulo: 'Identidade', Icone: IconeEscudo },
  { tipo: 'grupo', rotulo: 'Conexões' },
  { tipo: 'link', para: '/painel/integracoes', rotulo: 'Integrações', Icone: IconeTroca },
];

// Mesmo shell do mypockt (components/sidebar): sidebar fixa no desktop, deslizante no celular.
export function LayoutPainel() {
  // 1. Hooks
  const navigate = useNavigate();
  const sessao = useSessaoRepresentante();
  const cadastro = useCadastroEmAndamento();
  const sair = useSair();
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
  const inicial = razao_social.charAt(0).toUpperCase();

  // 4. Render
  return (
    <div className="bg-background min-h-screen">
      <header className="bg-sidebar border-sidebar-border sticky top-0 z-40 flex h-14 items-center gap-3 border-b px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMenuAberto(!menuAberto)}
          className="ic-trigger text-sidebar-muted hover:text-sidebar-foreground transition-colors"
          aria-label="Abrir menu"
          aria-expanded={menuAberto}
        >
          <IconeMenu className="icone-mono size-[22px]" />
        </button>
        <Link to="/painel" className="text-sidebar-foreground flex items-center">
          <Logo />
        </Link>
      </header>

      {menuAberto && (
        <div
          className="fixed inset-0 z-[42] bg-black/50 lg:hidden"
          onClick={() => setMenuAberto(false)}
        />
      )}

      <aside
        className={cn(
          'bg-sidebar border-sidebar-border fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r transition-transform duration-200 ease-out lg:translate-x-0',
          menuAberto ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="border-sidebar-border text-sidebar-foreground flex h-16 shrink-0 items-center border-b px-5">
          <Link to="/painel">
            <Logo />
          </Link>
        </div>

        <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-3">
          {NAVEGACAO.map((item, i) =>
            item.tipo === 'grupo' ? (
              <div key={item.rotulo} className={cn('px-3 pb-1.5', i === 0 ? 'pt-1' : 'pt-5')}>
                <span className="text-sidebar-muted/80 text-[12px] font-medium">{item.rotulo}</span>
              </div>
            ) : (
              <NavLink
                key={item.para}
                to={item.para}
                end={item.fim}
                onClick={() => setMenuAberto(false)}
                className={({ isActive }) =>
                  cn(
                    'ic-trigger flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] transition-all',
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground font-medium',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.Icone className={cn('size-5 shrink-0', !isActive && 'icone-mono')} />
                    <span className="flex-1">{item.rotulo}</span>
                  </>
                )}
              </NavLink>
            ),
          )}
        </nav>

        <div className="border-sidebar-border mx-3 mb-3 grid gap-1 border-t pt-3">
          <div className="flex items-center gap-3 px-3 py-1.5">
            <span className="bg-primary/20 text-primary flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
              {inicial}
            </span>
            <span className="text-sidebar-muted flex-1 truncate text-xs" title={razao_social}>
              {razao_social}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSair}
            disabled={sair.isPending}
            className="ic-trigger text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] font-medium transition-all disabled:opacity-50"
          >
            <IconeSair className="icone-mono size-5 shrink-0" />
            Sair
          </button>
        </div>
      </aside>

      <main className="min-h-[calc(100vh-3.5rem)] overflow-x-hidden lg:ml-60 lg:min-h-screen">
        <div className="mx-auto max-w-7xl p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
