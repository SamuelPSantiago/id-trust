import { useState, type FormEvent, type ReactNode } from 'react';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { Alert, AlertDescription, AlertTitle } from '../compartilhado/ui/alert';
import { Button } from '../compartilhado/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../compartilhado/ui/card';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { Reautenticacao } from './Reautenticacao';
import {
  useGerarChaveApi,
  useIntegracoes,
  useRemoverWebhook,
  useRevogarChaveApi,
  useSalvarWebhook,
  useTestarWebhook,
  type ChaveApi,
  type DestinoWebhook,
  type Webhook,
} from './useIntegracoes';

type AcaoPendente = { tipo: 'chave' } | { tipo: 'webhook'; destino: DestinoWebhook; url: string };

const WEBHOOKS: { destino: DestinoWebhook; titulo: string; texto: string }[] = [
  {
    destino: 'erp',
    titulo: 'ERP',
    texto:
      'Receba no ERP o resultado de cada validação de boleto e de conta, para liberar ou barrar o pagamento ao fornecedor.',
  },
  {
    destino: 'crm',
    titulo: 'CRM',
    texto:
      'Mantenha clientes e parceiros no CRM com o selo e o resultado das validações da identidade.',
  },
];

const ENDPOINTS = [
  'POST /api/v1/validacoes/boleto',
  'POST /api/v1/validacoes/conta',
  'GET /api/v1/fornecedores/{cnpj}',
];

function formatarData(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function descreverEnvio({ ultimo_status, ultimo_envio_em }: Webhook) {
  if (ultimo_status === null || ultimo_envio_em === null) return 'Nenhum envio ainda.';
  const quando = formatarData(ultimo_envio_em);
  if (ultimo_status >= 200 && ultimo_status < 300) return `Último envio entregue em ${quando}.`;
  if (ultimo_status === 0) return `Último envio sem resposta em ${quando}.`;
  return `Último envio recusado (HTTP ${ultimo_status}) em ${quando}.`;
}

export function IntegracoesPainel() {
  // 1. Hooks
  const integracoes = useIntegracoes();
  const gerarChave = useGerarChaveApi();
  const revogarChave = useRevogarChaveApi();
  const salvarWebhook = useSalvarWebhook();
  const removerWebhook = useRemoverWebhook();
  const testarWebhook = useTestarWebhook();
  const [pendente, setPendente] = useState<AcaoPendente | null>(null);
  const [segredo, setSegredo] = useState<{ titulo: string; valor: string } | null>(null);
  const erro =
    gerarChave.error ??
    revogarChave.error ??
    salvarWebhook.error ??
    removerWebhook.error ??
    testarWebhook.error;

  // 2. Handlers
  function handleElevado() {
    if (!pendente) return;
    setPendente(null);
    if (pendente.tipo === 'chave') {
      gerarChave.mutate(undefined, {
        onSuccess: (gerada) =>
          setSegredo({ titulo: 'Chave de acesso da API', valor: gerada.chave }),
      });
    } else {
      const { destino, url } = pendente;
      salvarWebhook.mutate(
        { destino, url },
        {
          onSuccess: (salvo) =>
            setSegredo({
              titulo: `Segredo do webhook ${destino.toUpperCase()}`,
              valor: salvo.segredo,
            }),
        },
      );
    }
  }

  // 4. Render
  const webhookDe = (destino: DestinoWebhook) =>
    integracoes.data?.webhooks.find((w) => w.destino === destino);

  return (
    <div className="grid gap-6">
      <h1 className="flex h-9 items-center text-base font-semibold tracking-tight">Integrações</h1>
      {pendente && (
        <Reautenticacao
          acao="gerenciar_integracoes"
          onElevado={handleElevado}
          onCancelar={() => setPendente(null)}
        />
      )}
      {segredo && <SegredoUnico {...segredo} onFechar={() => setSegredo(null)} />}
      {erro && <MensagemErro erro={erro} />}
      {integracoes.error ? (
        <MensagemErro erro={integracoes.error} />
      ) : !integracoes.data ? (
        <p className="text-muted-foreground text-sm">Carregando…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          <CartaoApi
            chave={integracoes.data.chave_api}
            ocupado={!!pendente || gerarChave.isPending || revogarChave.isPending}
            onGerar={() => setPendente({ tipo: 'chave' })}
            onRevogar={() => revogarChave.mutate()}
          />
          {WEBHOOKS.map(({ destino, titulo, texto }) => (
            <CartaoWebhook
              key={destino}
              destino={destino}
              titulo={titulo}
              texto={texto}
              webhook={webhookDe(destino)}
              ocupado={!!pendente || salvarWebhook.isPending || removerWebhook.isPending}
              testando={testarWebhook.isPending && testarWebhook.variables === destino}
              onConectar={(url) => setPendente({ tipo: 'webhook', destino, url })}
              onTestar={() => testarWebhook.mutate(destino)}
              onRemover={() => removerWebhook.mutate(destino)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function Selo({ ativo }: { ativo: boolean }) {
  return ativo ? (
    <span className="bg-primary/10 text-primary w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold">
      Conectado
    </span>
  ) : (
    <span className="text-muted-foreground bg-muted w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold">
      Disponível
    </span>
  );
}

function CartaoIntegracao({
  ativo,
  titulo,
  texto,
  children,
  rodape,
}: {
  ativo: boolean;
  titulo: string;
  texto: string;
  children?: ReactNode;
  rodape: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <Selo ativo={ativo} />
        <CardTitle className="text-lg">{titulo}</CardTitle>
        <CardDescription>{texto}</CardDescription>
      </CardHeader>
      {children && <CardContent className="grid gap-3 text-sm">{children}</CardContent>}
      <CardFooter className="mt-auto flex-wrap gap-2">{rodape}</CardFooter>
    </Card>
  );
}

function CartaoApi({
  chave,
  ocupado,
  onGerar,
  onRevogar,
}: {
  chave: ChaveApi | null;
  ocupado: boolean;
  onGerar: () => void;
  onRevogar: () => void;
}) {
  return (
    <CartaoIntegracao
      ativo={!!chave}
      titulo="API"
      texto="Valide boletos, contas e a identidade de fornecedores direto do seu sistema, com chave de acesso."
      rodape={
        chave ? (
          <>
            <Button variant="outline" onClick={onGerar} disabled={ocupado}>
              Gerar nova chave
            </Button>
            <Button variant="ghost" onClick={onRevogar} disabled={ocupado}>
              Revogar
            </Button>
          </>
        ) : (
          <Button onClick={onGerar} disabled={ocupado}>
            Gerar chave
          </Button>
        )
      }
    >
      {chave && (
        <>
          <p>
            Chave <code className="font-mono">{chave.prefixo}…</code> criada em{' '}
            {formatarData(chave.criada_em)}.
          </p>
          <ul className="text-muted-foreground grid gap-1 font-mono text-xs">
            {ENDPOINTS.map((endpoint) => (
              <li key={endpoint}>{endpoint}</li>
            ))}
          </ul>
          <a className="text-primary w-fit underline-offset-4 hover:underline" href="/api/docs">
            Ver a documentação da API
          </a>
        </>
      )}
    </CartaoIntegracao>
  );
}

function CartaoWebhook({
  destino,
  titulo,
  texto,
  webhook,
  ocupado,
  testando,
  onConectar,
  onTestar,
  onRemover,
}: {
  destino: DestinoWebhook;
  titulo: string;
  texto: string;
  webhook: Webhook | undefined;
  ocupado: boolean;
  testando: boolean;
  onConectar: (url: string) => void;
  onTestar: () => void;
  onRemover: () => void;
}) {
  // 1. Hooks
  const [url, setUrl] = useState('');

  // 2. Handlers
  function handleConectar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    onConectar(url.trim());
  }

  // 4. Render
  const idCampo = `webhook-${destino}`;
  if (webhook) {
    return (
      <CartaoIntegracao
        ativo
        titulo={titulo}
        texto={texto}
        rodape={
          <>
            <Button variant="outline" onClick={onTestar} disabled={ocupado || testando}>
              {testando ? 'Enviando…' : 'Enviar teste'}
            </Button>
            <Button variant="ghost" onClick={onRemover} disabled={ocupado}>
              Desconectar
            </Button>
          </>
        }
      >
        <p className="font-mono text-xs break-all">{webhook.url}</p>
        <p className="text-muted-foreground">{descreverEnvio(webhook)}</p>
      </CartaoIntegracao>
    );
  }
  return (
    <form onSubmit={handleConectar} className="grid">
      <CartaoIntegracao
        ativo={false}
        titulo={titulo}
        texto={texto}
        rodape={
          <Button type="submit" variant="outline" disabled={ocupado}>
            Conectar
          </Button>
        }
      >
        <div className="grid gap-2">
          <Label htmlFor={idCampo}>URL do webhook</Label>
          <Input
            id={idCampo}
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://"
            pattern="https://.*"
            required
          />
        </div>
      </CartaoIntegracao>
    </form>
  );
}

function SegredoUnico({
  titulo,
  valor,
  onFechar,
}: {
  titulo: string;
  valor: string;
  onFechar: () => void;
}) {
  // 1. Hooks
  const [copiado, setCopiado] = useState(false);

  // 2. Handlers
  function handleCopiar() {
    void navigator.clipboard.writeText(valor).then(() => setCopiado(true));
  }

  // 4. Render
  return (
    <Alert>
      <AlertTitle>{titulo}</AlertTitle>
      <AlertDescription className="grid gap-3">
        <p>Copie e guarde agora: por segurança, ela não aparece de novo.</p>
        <code className="bg-muted rounded-md px-3 py-2 font-mono text-xs break-all">{valor}</code>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={handleCopiar}>
            {copiado ? 'Copiado' : 'Copiar'}
          </Button>
          <Button size="sm" variant="ghost" onClick={onFechar}>
            Já guardei
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
