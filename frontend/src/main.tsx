import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import './compartilhado/estilos.css';
import './compartilhado/tema-glina.css';
import { ErroApi } from './compartilhado/api';
import { AvisoDemo } from './compartilhado/AvisoDemo';
import { roteador } from './rotas';

// Um 4xx é resposta definitiva do backend; só falha de comunicação e 5xx valem nova tentativa.
const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (tentativas, erro) =>
        !(erro instanceof ErroApi && erro.status >= 400 && erro.status < 500) && tentativas < 2,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsultas}>
      <RouterProvider router={roteador} />
      <AvisoDemo />
    </QueryClientProvider>
  </StrictMode>,
);
