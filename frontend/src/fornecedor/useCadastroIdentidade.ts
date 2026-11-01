import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroApi } from '../compartilhado/api';

export type TipoCanal = 'email' | 'telefone';

export interface CadastroIdentidade {
  id: string;
  cnpj: string;
  razao_social: string;
  status: 'em_verificacao' | 'ativa' | 'em_revisao' | 'suspensa';
  canal_tipo: TipoCanal;
  canal_destino: string;
  canal_confirmado: boolean;
  tem_fator: boolean;
}

export type MotivoCodigo =
  'codigo_incorreto' | 'codigo_expirado' | 'tentativas_esgotadas' | 'sem_codigo_ativo';

export interface ConfirmacaoCanal {
  confirmado: boolean;
  motivo: MotivoCodigo | null;
  tentativas_restantes: number | null;
  identidade: CadastroIdentidade;
}

export interface NovaIdentidade {
  cnpj: string;
  nome: string;
  cpf: string;
  email: string;
  canal_tipo: TipoCanal;
  canal_destino: string;
}

const CHAVE_CADASTRO = ['cadastro-identidade'];
const CHAVE_CAIXA = ['caixa-de-saida'];

export function useCadastroEmAndamento() {
  return useQuery({
    queryKey: CHAVE_CADASTRO,
    queryFn: async () => {
      try {
        return await api.get<CadastroIdentidade>('/identidades/cadastro');
      } catch (erro) {
        if (erro instanceof ErroApi && erro.status === 404) return null;
        throw erro;
      }
    },
    retry: false,
  });
}

export function useCriarIdentidade() {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: (dados: NovaIdentidade) => api.post<CadastroIdentidade>('/identidades', dados),
    onSuccess: (cadastro) => {
      clienteConsultas.setQueryData(CHAVE_CADASTRO, cadastro);
      void clienteConsultas.invalidateQueries({ queryKey: CHAVE_CAIXA });
    },
  });
}

export function useConfirmarCanal(id: string) {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: (codigo: string) =>
      api.post<ConfirmacaoCanal>(`/identidades/${id}/canal/confirmacao`, { codigo }),
    onSuccess: (confirmacao) => {
      clienteConsultas.setQueryData(CHAVE_CADASTRO, confirmacao.identidade);
      void clienteConsultas.invalidateQueries({ queryKey: CHAVE_CAIXA });
    },
  });
}

export function useReenviarCodigo(id: string) {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>(`/identidades/${id}/canal/codigo`),
    onSuccess: () => {
      void clienteConsultas.invalidateQueries({ queryKey: CHAVE_CAIXA });
    },
  });
}
