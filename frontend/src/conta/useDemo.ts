import { useQuery } from '@tanstack/react-query';
import { api, ErroApi } from '../compartilhado/api';
import type { StatusIdentidade } from '../compartilhado/SeloVerificado';

export interface ContaDemo {
  cnpj: string;
  razao_social: string;
  status: StatusIdentidade;
}

export interface Demo {
  codigo: string;
  segundos_restantes: number;
  contas: ContaDemo[];
}

export const STATUS_DEMO: Record<StatusIdentidade, string> = {
  ativa: 'Identidade ativa · libera todas as funções',
  em_verificacao: 'Em verificação · mostra uma camada pendente',
  em_revisao: 'Em revisão · mostra uma camada reprovada',
  suspensa: 'Suspensa',
};

// null = modo de demonstração desligado no servidor (404). O código troca a cada 30 s,
// então a consulta volta logo depois da virada da janela.
export function useDemo() {
  return useQuery({
    queryKey: ['demo'],
    queryFn: async () => {
      try {
        return await api.get<Demo>('/autenticacao/demo');
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 404) return null;
        throw erro;
      }
    },
    retry: false,
    refetchInterval: (consulta) =>
      consulta.state.data ? consulta.state.data.segundos_restantes * 1000 + 500 : false,
  });
}
