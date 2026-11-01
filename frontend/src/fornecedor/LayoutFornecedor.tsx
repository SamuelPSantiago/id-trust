import { Link, Outlet } from 'react-router';

export function LayoutFornecedor() {
  return (
    <>
      <header className="cabecalho">
        <Link to="/">Id Trust</Link>
        <span>·</span>
        <span>Portal do fornecedor</span>
        <span>·</span>
        <Link to="/caixa-de-saida">Caixa de saída</Link>
      </header>
      <main>
        <Outlet />
      </main>
    </>
  );
}
