import { Outlet } from 'react-router';
import { Cabecalho } from '../compartilhado/Cabecalho';

export function LayoutPagador() {
  return (
    <>
      <Cabecalho secao="Painel do pagador" />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <Outlet />
      </main>
    </>
  );
}
