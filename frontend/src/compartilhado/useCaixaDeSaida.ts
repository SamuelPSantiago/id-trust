import { useQuery } from '@tanstack/react-query';
import { api } from './api';

export interface Mensagem {
  id: string;
  destino: string;
  assunto: string;
  corpo: string;
  criada_em: string;
}

export function useCaixaDeSaida() {
  return useQuery({
    queryKey: ['caixa-de-saida'],
    queryFn: () => api.get<{ itens: Mensagem[] }>('/caixa-de-saida'),
    // A demo vê o código chegar sem recarregar a página.
    refetchInterval: 5000,
  });
}
