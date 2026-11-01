import { createBrowserRouter } from 'react-router';
import { PaginaInicial } from './compartilhado/PaginaInicial';
import { PaginaNaoEncontrada } from './compartilhado/PaginaNaoEncontrada';
import { CadastroIdentidade } from './conta/CadastroIdentidade';
import { Entrar } from './conta/Entrar';
import { IdentidadePainel } from './conta/IdentidadePainel';
import { InicioPainel } from './conta/InicioPainel';
import { IntegracoesPainel } from './conta/IntegracoesPainel';
import { LayoutPainel } from './conta/LayoutPainel';
import { ValidacaoPlanilha } from './conta/ValidacaoPlanilha';

// Uma conta só: a identidade do CNPJ recebe como fornecedor e consulta como pagador.
export const roteador = createBrowserRouter([
  { path: '/', element: <PaginaInicial /> },
  // Tela cheia, sem o cabeçalho do painel: formulário à esquerda e vitrine à direita.
  { path: '/cadastro', element: <CadastroIdentidade /> },
  { path: '/entrar', element: <Entrar /> },
  {
    path: '/painel',
    element: <LayoutPainel />,
    children: [
      { index: true, element: <InicioPainel /> },
      { path: 'identidade', element: <IdentidadePainel /> },
      { path: 'validar', element: <ValidacaoPlanilha /> },
      { path: 'integracoes', element: <IntegracoesPainel /> },
    ],
  },
  { path: '*', element: <PaginaNaoEncontrada /> },
]);
