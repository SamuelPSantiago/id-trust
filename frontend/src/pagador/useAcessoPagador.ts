import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroApi } from '../compartilhado/api';

export interface SessaoPagador {
  papel: 'usuario_pagador';
  pagador_id: string;
  cnpj: string;
  nome: string;
  email: string;
}

export interface LoginPagador {
  autenticado: boolean;
  motivo: 'credenciais_invalidas' | 'bloqueado' | null;
  bloqueado_ate: string | null;
  sessao: SessaoPagador | null;
}

const CHAVE_SESSAO = ['sessao-pagador'];

export function useSessaoPagador() {
  return useQuery({
    queryKey: CHAVE_SESSAO,
    queryFn: async () => {
      try {
        return await api.get<SessaoPagador>('/autenticacao/pagador/sessao');
      } catch (erro) {
        if (erro instanceof ErroApi && (erro.status === 401 || erro.status === 403)) return null;
        throw erro;
      }
    },
    retry: false,
  });
}

export function useCadastrarPagador() {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: (dados: { cnpj: string; nome: string; email: string; senha: string }) =>
      api.post<SessaoPagador>('/autenticacao/pagador/cadastro', dados),
    // A sessão nova substitui qualquer outra do navegador (inclusive de representante).
    onSuccess: () => clienteConsultas.clear(),
  });
}

export function useEntrarPagador() {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: (dados: { email: string; senha: string }) =>
      api.post<LoginPagador>('/autenticacao/pagador/login', dados),
    onSuccess: (resultado) => {
      if (resultado.autenticado) clienteConsultas.clear();
    },
  });
}
