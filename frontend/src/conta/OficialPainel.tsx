import { useMutation, useQuery } from '@tanstack/react-query';
import { Fragment, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../compartilhado/api';
import { TituloPagina } from '../compartilhado/TituloPagina';
import { IconeAlerta, IconeAprovado, IconeLinkExterno } from '../compartilhado/icones/icones';
import { LinaDica } from '../compartilhado/Lina';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { Button } from '../compartilhado/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../compartilhado/ui/card';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { cn } from '../compartilhado/ui/utils';

type Risco = 'baixo' | 'atencao' | 'perigo';

interface Verificacao {
  tipo: 'link' | 'carteira' | 'codigo' | 'desconhecido';
  oficial: boolean;
  titulo: string;
  alertas: string[];
  onchain: { confirmado: boolean; link: string | null } | null;
}

interface Decodificacao {
  contrato: { endereco: string; nome: string | null; oficial: boolean };
  funcao: string | null;
  parametros: { nome: string; valor: string }[];
  resumo: string;
  risco: Risco;
  motivos: string[];
  link?: string;
}

interface Caso {
  rotulo: string;
  legitimo: boolean;
  acertou: boolean;
  entrada: { valor?: string; para?: string; dados?: string };
}

interface Avaliacao {
  casos: Caso[];
  acertos: number;
  total: number;
  falsos_positivos: number;
  legitimos: number;
  falsos_negativos: number;
  maliciosos: number;
}

interface Registro {
  assinante: string;
  assinatura: string;
  contrato: string | null;
}

const RISCO: Record<Risco, { rotulo: string; classe: string; lina: string }> = {
  baixo: {
    rotulo: 'Risco baixo',
    classe: 'bg-sucesso/10 text-sucesso',
    lina: 'Tudo certo com o que você vai assinar. Mesmo assim, só confirme se foi você quem pediu.',
  },
  atencao: {
    rotulo: 'Atenção',
    classe: 'bg-aviso/10 text-aviso',
    lina: 'Calma: leia os pontos abaixo antes de confirmar. Na dúvida, não assine e fale com a gente.',
  },
  perigo: {
    rotulo: 'Perigo',
    classe: 'bg-destructive/10 text-destructive',
    lina: 'Eu não assinaria isso. Se alguém está apressando você, é sinal de golpe.',
  },
};

const abreviar = (e: string) => `${e.slice(0, 8)}…${e.slice(-6)}`;

function Selo({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium',
        ok ? 'bg-sucesso/10 text-sucesso' : 'bg-destructive/10 text-destructive',
      )}
    >
      {ok ? <IconeAprovado className="size-4" /> : <IconeAlerta className="size-4" />}
      {children}
    </span>
  );
}

function Exemplos({ casos, onEscolher }: { casos: Caso[]; onEscolher: (c: Caso) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {casos.map((caso) => (
        <button
          key={caso.rotulo}
          type="button"
          onClick={() => onEscolher(caso)}
          className="border-border hover:bg-muted rounded-full border px-3 py-1 text-xs"
        >
          <span className="text-muted-foreground">
            {caso.legitimo ? 'Legítimo · ' : 'Golpe · '}
          </span>
          {caso.rotulo}
        </button>
      ))}
    </div>
  );
}

function Verificador({ casos }: { casos: Caso[] }) {
  const [valor, setValor] = useState('');
  const verificar = useMutation({
    mutationFn: (v: string) => api.post<Verificacao>('/oficial/verificar', { valor: v }),
  });
  const r = verificar.data;

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (valor.trim()) verificar.mutate(valor.trim());
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Isto é oficial?</CardTitle>
        <CardDescription>
          Cole o link, o código do comunicado (IDT-XXXX-XXXX) ou o endereço da carteira que você
          recebeu. A resposta sai do nosso registro assinado e da blockchain.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <form onSubmit={enviar} className="flex gap-2 max-sm:flex-col">
          <Label htmlFor="valor-oficial" className="sr-only">
            Link, código ou carteira
          </Label>
          <Input
            id="valor-oficial"
            value={valor}
            maxLength={500}
            onChange={(e) => setValor(e.target.value)}
            placeholder="https://… · IDT-XXXX-XXXX · 0x…"
            className="h-11"
          />
          <Button type="submit" className="h-11" disabled={verificar.isPending}>
            Verificar
          </Button>
        </form>
        <Exemplos
          casos={casos}
          onEscolher={(c) => {
            setValor(c.entrada.valor ?? '');
            verificar.mutate(c.entrada.valor ?? '');
          }}
        />
        {verificar.isError && <MensagemErro erro={verificar.error} />}
        {r && (
          <div className="border-border grid gap-4 rounded-lg border p-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-3">
              <Selo ok={r.oficial}>{r.oficial ? 'Oficial' : 'Não reconhecido'}</Selo>
              <span className="text-[15px]">{r.titulo}</span>
            </div>
            {r.alertas.length > 0 && (
              <ul className="text-muted-foreground list-disc pl-5 text-sm">
                {r.alertas.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
            {r.onchain?.link && (
              <a
                href={r.onchain.link}
                target="_blank"
                rel="noreferrer"
                className="text-primary inline-flex items-center gap-1 text-sm underline underline-offset-4"
              >
                {r.onchain.confirmado ? 'Confirmado' : 'Revogado'} no contrato RegistroOficial
                (Sepolia)
                <IconeLinkExterno className="size-3.5" />
              </a>
            )}
            <LinaDica>
              {r.oficial
                ? 'Pode seguir: isso é nosso, conferido no registro assinado.'
                : 'Pare aqui. Não reconheço isso como nosso: não clique, não pague e não passe códigos. Fale com a gente só pelo idtrust.com.br.'}
            </LinaDica>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Decodificador({ casos }: { casos: Caso[] }) {
  const [hash, setHash] = useState('');
  const [para, setPara] = useState('');
  const [dados, setDados] = useState('');
  const decodificar = useMutation({
    mutationFn: (corpo: object) => api.post<Decodificacao>('/oficial/decodificar', corpo),
  });
  const r = decodificar.data;

  function enviar(e: FormEvent) {
    e.preventDefault();
    decodificar.mutate(
      hash.trim() ? { hash: hash.trim() } : { para: para.trim(), dados: dados.trim() || '0x' },
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Antes de assinar</CardTitle>
        <CardDescription>
          Traduzimos a transação que a carteira pede para você assinar: o que sai, para quem e com
          qual risco. Use o hash de uma transação da Sepolia ou o destino e os dados que a carteira
          mostra.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <form onSubmit={enviar} className="grid gap-3">
          <div className="grid gap-2">
            <Label htmlFor="hash-tx">Hash da transação (Sepolia)</Label>
            <Input
              id="hash-tx"
              value={hash}
              onChange={(e) => setHash(e.target.value)}
              placeholder="0x… (66 caracteres)"
            />
          </div>
          <p className="text-muted-foreground text-xs">ou</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
            <div className="grid gap-2">
              <Label htmlFor="para-tx">Contrato de destino</Label>
              <Input
                id="para-tx"
                value={para}
                onChange={(e) => setPara(e.target.value)}
                placeholder="0x…"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dados-tx">Dados (calldata)</Label>
              <Input
                id="dados-tx"
                value={dados}
                onChange={(e) => setDados(e.target.value)}
                placeholder="0x095ea7b3…"
              />
            </div>
          </div>
          <Button
            type="submit"
            className="h-11 w-fit"
            disabled={decodificar.isPending || (!hash.trim() && !para.trim())}
          >
            Traduzir transação
          </Button>
        </form>
        <Exemplos
          casos={casos}
          onEscolher={(c) => {
            setHash('');
            setPara(c.entrada.para ?? '');
            setDados(c.entrada.dados ?? '');
            decodificar.mutate(c.entrada);
          }}
        />
        {decodificar.isError && <MensagemErro erro={decodificar.error} />}
        {r && (
          <div className="border-border grid gap-4 rounded-lg border p-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={cn('rounded-full px-3 py-1 text-sm font-medium', RISCO[r.risco].classe)}
              >
                {RISCO[r.risco].rotulo}
              </span>
              <span className="font-mono text-sm">{r.funcao ?? 'função desconhecida'}</span>
            </div>
            <p className="text-[16px] leading-relaxed">{r.resumo}</p>
            <ul className="text-muted-foreground list-disc pl-5 text-sm">
              {r.motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
            <details className="text-sm">
              <summary className="cursor-pointer">Detalhes técnicos</summary>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-xs break-all">
                <dt>contrato</dt>
                <dd>
                  {r.contrato.endereco} {r.contrato.nome && `(${r.contrato.nome})`}
                </dd>
                {r.parametros.map((p) => (
                  <Fragment key={p.nome}>
                    <dt>{p.nome}</dt>
                    <dd>{p.valor}</dd>
                  </Fragment>
                ))}
              </dl>
            </details>
            {r.link && (
              <a
                href={r.link}
                target="_blank"
                rel="noreferrer"
                className="text-primary inline-flex items-center gap-1 text-sm underline underline-offset-4"
              >
                Ver no explorador da Sepolia <IconeLinkExterno className="size-3.5" />
              </a>
            )}
            <LinaDica>{RISCO[r.risco].lina}</LinaDica>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Placar({ avaliacao }: { avaliacao: Avaliacao }) {
  const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(d, 1))}%`;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Como o verificador se sai</CardTitle>
        <CardDescription>
          Casos legítimos e de golpe rodados agora, ao vivo, pelas mesmas regras acima.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-3xl">
            {avaliacao.acertos}/{avaliacao.total}
          </p>
          <p className="text-muted-foreground text-sm">acertos</p>
        </div>
        <div>
          <p className="text-3xl">{pct(avaliacao.falsos_positivos, avaliacao.legitimos)}</p>
          <p className="text-muted-foreground text-sm">
            falsos positivos ({avaliacao.falsos_positivos} de {avaliacao.legitimos} legítimos)
          </p>
        </div>
        <div>
          <p className="text-3xl">{pct(avaliacao.falsos_negativos, avaliacao.maliciosos)}</p>
          <p className="text-muted-foreground text-sm">
            golpes que passaram ({avaliacao.falsos_negativos} de {avaliacao.maliciosos})
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// Só no painel: quem checa também é checado (identidade ativa), formando a base verificada.
export function OficialPainel() {
  const avaliacao = useQuery({
    queryKey: ['oficial', 'avaliacao'],
    queryFn: () => api.get<Avaliacao>('/oficial/avaliacao'),
  });
  const registro = useQuery({
    queryKey: ['oficial', 'registro'],
    queryFn: () => api.get<Registro>('/oficial/registro'),
  });
  const casos = avaliacao.data?.casos ?? [];

  return (
    <div className="grid grid-cols-1 gap-6">
      <TituloPagina titulo="Isto é oficial?" />
      <LinaDica>
        Golpista copia logo, PDF e até voz. Antes de clicar, pagar ou assinar, confira aqui: leva
        menos de 10 segundos.
      </LinaDica>
      <Verificador casos={casos.filter((c) => c.entrada.valor !== undefined)} />
      <Decodificador casos={casos.filter((c) => c.entrada.para !== undefined)} />
      {avaliacao.data && <Placar avaliacao={avaliacao.data} />}
      {registro.data && (
        <p className="text-muted-foreground text-xs leading-relaxed break-all">
          Registro assinado pela carteira oficial {abreviar(registro.data.assinante)} (EIP-191).
          Confira você mesmo em <code>/api/oficial/registro</code>
          {registro.data.contrato && (
            <>
              {' '}
              e no{' '}
              <a
                href={registro.data.contrato}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                contrato na Sepolia
              </a>
            </>
          )}
          .
        </p>
      )}
    </div>
  );
}
