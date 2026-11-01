import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroApi } from '../compartilhado/api';
import {
  criarPasskey,
  usarPasskey,
  type OpcoesLoginPasskey,
  type OpcoesRegistroPasskey,
} from '../compartilhado/webauthn';

export interface SessaoRepresentante {
  papel: 'representante';
  identidade_id: string;
  cnpj: string;
  razao_social: string;
  fator: 'passkey' | 'totp';
}

export interface TotpPendente {
  segredo: string;
  uri: string;
}

export type FatorLogin = 'passkey' | 'totp';

export interface OpcoesLogin {
  fator: FatorLogin;
  opcoes_passkey: OpcoesLoginPasskey | null;
}

export type MotivoLoginTotp = 'codigo_invalido' | 'bloqueado';

export interface LoginTotp {
  autenticado: boolean;
  motivo: MotivoLoginTotp | null;
  bloqueado_ate: string | null;
  sessao: SessaoRepresentante | null;
}

const CHAVE_SESSAO = ['sessao-representante'];
const CHAVE_CADASTRO = ['cadastro-identidade'];

function useAoAutenticar() {
  const clienteConsultas = useQueryClient();
  // reset e não invalidate: o null em cache de antes do login (401/404) faria o painel,
  // ao montar, redirecionar para /entrar antes de o refetch terminar.
  return () => {
    void clienteConsultas.resetQueries({ queryKey: CHAVE_SESSAO });
    void clienteConsultas.resetQueries({ queryKey: CHAVE_CADASTRO });
  };
}

export function useSessaoRepresentante() {
  return useQuery({
    queryKey: CHAVE_SESSAO,
    queryFn: async () => {
      try {
        return await api.get<SessaoRepresentante>('/autenticacao/sessao');
      } catch (erro) {
        if (erro instanceof ErroApi && (erro.status === 401 || erro.status === 403)) return null;
        throw erro;
      }
    },
    retry: false,
  });
}

export function useRegistrarPasskey() {
  const aoAutenticar = useAoAutenticar();
  return useMutation({
    mutationFn: async () => {
      const opcoes = await api.post<OpcoesRegistroPasskey>('/autenticacao/passkey/registro/opcoes');
      const credencial = await criarPasskey(opcoes);
      return api.post<SessaoRepresentante>('/autenticacao/passkey/registro', { credencial });
    },
    onSuccess: aoAutenticar,
  });
}

export function useIniciarTotp() {
  return useMutation({
    mutationFn: () => api.post<TotpPendente>('/autenticacao/totp/registro'),
  });
}

export function useConfirmarTotp() {
  const aoAutenticar = useAoAutenticar();
  return useMutation({
    mutationFn: (codigo: string) =>
      api.post<SessaoRepresentante>('/autenticacao/totp/registro/confirmacao', { codigo }),
    onSuccess: aoAutenticar,
  });
}

export function useOpcoesLogin() {
  return useMutation({
    mutationFn: (cnpj: string) => api.post<OpcoesLogin>('/autenticacao/login/opcoes', { cnpj }),
  });
}

export function useEntrarComPasskey() {
  const aoAutenticar = useAoAutenticar();
  return useMutation({
    mutationFn: async (opcoes: OpcoesLoginPasskey) => {
      const credencial = await usarPasskey(opcoes);
      return api.post<SessaoRepresentante>('/autenticacao/login/passkey', { credencial });
    },
    onSuccess: aoAutenticar,
  });
}

export function useEntrarComTotp() {
  const aoAutenticar = useAoAutenticar();
  return useMutation({
    mutationFn: (dados: { cnpj: string; codigo: string }) =>
      api.post<LoginTotp>('/autenticacao/login/totp', dados),
    onSuccess: (resultado) => {
      if (resultado.autenticado) aoAutenticar();
    },
  });
}

export function useSair() {
  const clienteConsultas = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>('/autenticacao/sessao/encerrar'),
    onSuccess: () => clienteConsultas.clear(),
  });
}
