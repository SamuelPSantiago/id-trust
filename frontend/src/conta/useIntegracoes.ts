import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../compartilhado/api';

export type DestinoWebhook = 'erp' | 'crm';

export interface ChaveApi {
  prefixo: string;
  criada_em: string;
}

export interface Webhook {
  destino: DestinoWebhook;
  url: string;
  ultimo_envio_em: string | null;
  ultimo_status: number | null;
}

export interface Integracoes {
  chave_api: ChaveApi | null;
  webhooks: Webhook[];
}

const CHAVE_INTEGRACOES = ['integracoes'];

export function useIntegracoes() {
  return useQuery({
    queryKey: CHAVE_INTEGRACOES,
    queryFn: () => api.get<Integracoes>('/integracoes'),
  });
}

function useAtualizarAoConcluir() {
  const clienteConsultas = useQueryClient();
  return () => void clienteConsultas.invalidateQueries({ queryKey: CHAVE_INTEGRACOES });
}

export function useGerarChaveApi() {
  const onSettled = useAtualizarAoConcluir();
  return useMutation({
    mutationFn: () => api.post<ChaveApi & { chave: string }>('/integracoes/chave-api'),
    onSettled,
  });
}

export function useRevogarChaveApi() {
  const onSettled = useAtualizarAoConcluir();
  return useMutation({
    mutationFn: () => api.post<void>('/integracoes/chave-api/revogar'),
    onSettled,
  });
}

export function useSalvarWebhook() {
  const onSettled = useAtualizarAoConcluir();
  return useMutation({
    mutationFn: ({ destino, url }: { destino: DestinoWebhook; url: string }) =>
      api.post<Webhook & { segredo: string }>(`/integracoes/webhooks/${destino}`, { url }),
    onSettled,
  });
}

export function useRemoverWebhook() {
  const onSettled = useAtualizarAoConcluir();
  return useMutation({
    mutationFn: (destino: DestinoWebhook) =>
      api.post<void>(`/integracoes/webhooks/${destino}/remover`),
    onSettled,
  });
}

export function useTestarWebhook() {
  const onSettled = useAtualizarAoConcluir();
  return useMutation({
    mutationFn: (destino: DestinoWebhook) =>
      api.post<{ entregue: boolean; status_http: number }>(
        `/integracoes/webhooks/${destino}/teste`,
      ),
    onSettled,
  });
}
