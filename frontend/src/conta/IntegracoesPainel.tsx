import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { IconeLinkExterno } from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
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
import { cn } from '../compartilhado/ui/utils';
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
    texto: 'Receba no ERP o resultado de cada validação para liberar ou barrar o pagamento.',
  },
  {
    destino: 'crm',
    titulo: 'CRM',
    texto: 'Mantenha clientes e parceiros no CRM com o selo e o resultado das validações.',
  },
];

function formatarData(iso: string) {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function descreverEnvio({ ultimo_status, ultimo_envio_em }: Webhook) {
  if (ultimo_status === null || ultimo_envio_em === null) {
    return { tom: 'neutro', texto: 'Nenhum envio ainda' } as const;
  }
  const quando = formatarData(ultimo_envio_em);
  if (ultimo_status >= 200 && ultimo_status < 300) {
    return { tom: 'ok', texto: `Entregue em ${quando}` } as const;
  }
  const motivo = ultimo_status === 0 ? 'sem resposta' : `HTTP ${ultimo_status}`;
  return { tom: 'falha', texto: `Falhou (${motivo}) em ${quando}` } as const;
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
    if (pendente.tipo === 'chave') gerarChave.mutate();
    else salvarWebhook.mutate({ destino: pendente.destino, url: pendente.url });
  }

  // 4. Render
  const webhookDe = (destino: DestinoWebhook) =>
    integracoes.data?.webhooks.find((w) => w.destino === destino);

  return (
    <div className="grid gap-6">
      <h1 className="flex h-9 items-center text-base font-semibold tracking-tight">Integrações</h1>
      <div className="bg-card border-border-subtle flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-5 shadow-xs">
        <div className="grid gap-1">
          <span className="font-semibold">Sem integração? Valide por planilha</span>
          <span className="text-muted-foreground text-sm">
            Suba um CSV com os CNPJs e as contas dos fornecedores e valide tudo na hora.
          </span>
        </div>
        <Button asChild variant="outline">
          <Link to="/painel/validar">Validar planilha</Link>
        </Button>
      </div>
      {pendente && (
        <Reautenticacao
          acao="gerenciar_integracoes"
          onElevado={handleElevado}
          onCancelar={() => setPendente(null)}
        />
      )}
      {erro && <MensagemErro erro={erro} />}
      {integracoes.error ? (
        <MensagemErro erro={integracoes.error} />
      ) : !integracoes.data ? (
        <p className="text-muted-foreground text-sm">Carregando…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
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

function CartaoIntegracao({
  conectado,
  titulo,
  texto,
  children,
  rodape,
}: {
  conectado: boolean;
  titulo: string;
  texto: string;
  children: ReactNode;
  rodape: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-lg">{titulo}</CardTitle>
          {conectado && (
            <span className="bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Conectado
            </span>
          )}
        </div>
        <CardDescription>{texto}</CardDescription>
      </CardHeader>
      <CardContent className="grid min-w-0 gap-4 text-sm">{children}</CardContent>
      <CardFooter className="mt-auto flex-wrap gap-2 border-t">{rodape}</CardFooter>
    </Card>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="text-muted-foreground text-xs">{rotulo}</span>
      {children}
    </div>
  );
}

function CampoSecreto({ valor }: { valor: string }) {
  // 1. Hooks
  const [visivel, setVisivel] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // 2. Handlers
  function handleCopiar() {
    void navigator.clipboard.writeText(valor).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  }

  // 4. Render
  return (
    <div className="bg-muted flex min-w-0 items-center gap-1 rounded-lg py-1 pr-1 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-xs">
        {visivel ? valor : `${valor.slice(0, 8)}${'•'.repeat(8)}`}
      </code>
      <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setVisivel(!visivel)}>
        {visivel ? 'Ocultar' : 'Mostrar'}
      </Button>
      <Button size="sm" variant="outline" className="h-7 px-3" onClick={handleCopiar}>
        {copiado ? 'Copiado' : 'Copiar'}
      </Button>
    </div>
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
      conectado={!!chave}
      titulo="API"
      texto="Valide boletos, contas e a identidade de fornecedores direto do seu sistema."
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
      {chave ? (
        <Campo rotulo={`Chave de acesso · criada em ${formatarData(chave.criada_em)}`}>
          <CampoSecreto valor={chave.chave} />
        </Campo>
      ) : (
        <p className="text-muted-foreground">
          Gere uma chave e envie no cabeçalho <code className="font-mono">Authorization</code>.
        </p>
      )}
      <a
        className="text-primary inline-flex w-fit items-center gap-1 underline-offset-4 hover:underline"
        href="/api/docs"
        target="_blank"
        rel="noreferrer"
      >
        Documentação da API
        <IconeLinkExterno className="size-3.5" />
      </a>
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
    const envio = descreverEnvio(webhook);
    return (
      <CartaoIntegracao
        conectado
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
        <Campo rotulo="URL">
          <p className="font-mono text-xs break-all">{webhook.url}</p>
        </Campo>
        <Campo rotulo="Segredo da assinatura">
          <CampoSecreto valor={webhook.segredo} />
        </Campo>
        <p className="text-muted-foreground flex items-center gap-2 text-xs">
          <span
            className={cn(
              'size-2 rounded-full',
              envio.tom === 'ok' && 'bg-emerald-500',
              envio.tom === 'falha' && 'bg-destructive',
              envio.tom === 'neutro' && 'bg-muted-foreground/40',
            )}
          />
          {envio.texto}
        </p>
      </CartaoIntegracao>
    );
  }
  return (
    <form onSubmit={handleConectar} className="grid">
      <CartaoIntegracao
        conectado={false}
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
