import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { api } from '../compartilhado/api';
import type { CadastroIdentidade } from './useCadastroIdentidade';

export type CamadaVerificacao = 'empresa' | 'cpf_no_qsa' | 'prova_de_vida' | 'titularidade';

export type ResultadoVerificacao = 'aprovada' | 'reprovada' | 'pendente';

export interface CamadaSaida {
  camada: CamadaVerificacao;
  resultado: ResultadoVerificacao | null;
  fonte: string | null;
  verificada_em: string | null;
}

export interface Verificacoes {
  identidade_id: string;
  status: CadastroIdentidade['status'];
  ativada_em: string | null;
  camadas: CamadaSaida[];
  url_prova_de_vida?: string | null;
}

export type ContaInicial =
  | { tipo: 'chave_pix'; chave: string }
  | { tipo: 'conta'; banco: string; agencia: string; numero: string };

const CHAVE_CADASTRO = ['cadastro-identidade'];

function chaveVerificacoes(id: string) {
  return ['verificacoes', id];
}

function opcoesDaAcao(clienteConsultas: QueryClient, id: string) {
  return {
    onSuccess: (verificacoes: Verificacoes) => {
      clienteConsultas.setQueryData(chaveVerificacoes(id), verificacoes);
      clienteConsultas.setQueryData<CadastroIdentidade | null>(
        CHAVE_CADASTRO,
        (antigo) => antigo && { ...antigo, status: verificacoes.status },
      );
    },
    // Um 409 indica que a tela está atrás do backend (outra aba avançou a etapa).
    onError: () => {
      void clienteConsultas.invalidateQueries({ queryKey: chaveVerificacoes(id) });
    },
  };
}

export function useVerificacoes(id: string) {
  return useQuery({
    queryKey: chaveVerificacoes(id),
    queryFn: () => api.get<Verificacoes>(`/identidades/${id}/verificacoes`),
  });
}

export function useFazerProvaDeVida(id: string) {
  const clienteConsultas = useQueryClient();
  const opcoes = opcoesDaAcao(clienteConsultas, id);
  return useMutation({
    mutationFn: () => api.post<Verificacoes>(`/identidades/${id}/prova-de-vida`),
    ...opcoes,
    onSuccess: (verificacoes: Verificacoes) => {
      opcoes.onSuccess(verificacoes);
      // Provedor externo (Didit): a prova acontece lá, que devolve para o cadastro.
      if (verificacoes.url_prova_de_vida) window.location.assign(verificacoes.url_prova_de_vida);
    },
  });
}

export function useCadastrarContaInicial(id: string) {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: (conta: ContaInicial) =>
      api.post<Verificacoes>(`/identidades/${id}/conta-inicial`, conta),
    ...opcoesDaAcao(clienteConsultas, id),
  });
}

export function useRefazerEmpresa(id: string) {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<Verificacoes>(`/identidades/${id}/empresa`),
    ...opcoesDaAcao(clienteConsultas, id),
  });
}
