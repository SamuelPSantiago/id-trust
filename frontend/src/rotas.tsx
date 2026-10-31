import { createBrowserRouter } from 'react-router';
import { PaginaInicial } from './compartilhado/PaginaInicial';
import { PaginaNaoEncontrada } from './compartilhado/PaginaNaoEncontrada';
import { InicioFornecedor } from './fornecedor/InicioFornecedor';
import { LayoutFornecedor } from './fornecedor/LayoutFornecedor';
import { InicioPagador } from './pagador/InicioPagador';
import { LayoutPagador } from './pagador/LayoutPagador';

export const roteador = createBrowserRouter([
  { path: '/', element: <PaginaInicial /> },
  {
    path: '/fornecedor',
    element: <LayoutFornecedor />,
    children: [{ index: true, element: <InicioFornecedor /> }],
  },
  {
    path: '/pagador',
    element: <LayoutPagador />,
    children: [{ index: true, element: <InicioPagador /> }],
  },
  { path: '*', element: <PaginaNaoEncontrada /> },
]);
