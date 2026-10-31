import { Link, Outlet } from 'react-router';

export function LayoutFornecedor() {
  return (
    <>
      <header className="cabecalho">
        <Link to="/">Id Trust</Link>
        <span>·</span>
        <span>Portal do fornecedor</span>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
