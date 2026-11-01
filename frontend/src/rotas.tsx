import { createBrowserRouter } from 'react-router';
import { CaixaDeSaida } from './compartilhado/CaixaDeSaida';
import { PaginaInicial } from './compartilhado/PaginaInicial';
import { PaginaNaoEncontrada } from './compartilhado/PaginaNaoEncontrada';
import { CadastroIdentidade } from './fornecedor/CadastroIdentidade';
import { EntrarFornecedor } from './fornecedor/EntrarFornecedor';
import { InicioFornecedor } from './fornecedor/InicioFornecedor';
import { LayoutFornecedor } from './fornecedor/LayoutFornecedor';
import { InicioPagador } from './pagador/InicioPagador';
import { LayoutPagador } from './pagador/LayoutPagador';

export const roteador = createBrowserRouter([
  { path: '/', element: <PaginaInicial /> },
  // Tela cheia, sem o cabeçalho do portal: formulário à esquerda e vitrine à direita.
  { path: '/fornecedor/cadastro', element: <CadastroIdentidade /> },
  {
    path: '/fornecedor',
    element: <LayoutFornecedor />,
    children: [
      { index: true, element: <InicioFornecedor /> },
      { path: 'entrar', element: <EntrarFornecedor /> },
    ],
  },
  {
    path: '/pagador',
    element: <LayoutPagador />,
    children: [{ index: true, element: <InicioPagador /> }],
  },
  { path: '/caixa-de-saida', element: <CaixaDeSaida /> },
  { path: '*', element: <PaginaNaoEncontrada /> },
]);
