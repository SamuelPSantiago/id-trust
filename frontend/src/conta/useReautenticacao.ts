import { useMutation } from '@tanstack/react-query';
import { api } from '../compartilhado/api';
import { usarPasskey, type OpcoesLoginPasskey } from '../compartilhado/webauthn';

export type AcaoSensivel = 'troca_conta' | 'gerenciar_integracoes' | 'gerenciar_canais';

export interface Elevacao {
  acao: AcaoSensivel;
  fator: 'passkey' | 'totp';
  expira_em: string;
}

export interface ResultadoElevacaoTotp {
  elevado: boolean;
  motivo: 'codigo_invalido' | 'bloqueado' | null;
  elevacao: Elevacao | null;
}

export function useElevarComPasskey() {
  return useMutation({
    mutationFn: async (acao: AcaoSensivel) => {
      const opcoes = await api.post<OpcoesLoginPasskey>('/autenticacao/elevacao/passkey/opcoes', {
        acao,
      });
      const credencial = await usarPasskey(opcoes);
      return api.post<Elevacao>('/autenticacao/elevacao/passkey', { credencial });
    },
  });
}

export function useElevarComTotp() {
  return useMutation({
    mutationFn: (dados: { acao: AcaoSensivel; codigo: string }) =>
      api.post<ResultadoElevacaoTotp>('/autenticacao/elevacao/totp', dados),
  });
}
