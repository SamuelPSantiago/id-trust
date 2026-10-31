import { Link, Outlet } from 'react-router';

export function LayoutPagador() {
  return (
    <>
      <header className="cabecalho">
        <Link to="/">Id Trust</Link>
        <span>·</span>
        <span>Painel do pagador</span>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
