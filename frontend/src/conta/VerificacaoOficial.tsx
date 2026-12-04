import { useMutation } from '@tanstack/react-query';
import { Fragment, useState, type FormEvent, type ReactNode } from 'react';
import { api } from '../compartilhado/api';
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
import { RISCO, type Risco } from './riscoOficial';

// Abas "Isto é oficial?" e "Antes de assinar" da tela Validar (desafio 10).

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

export function Selo({ ok, children }: { ok: boolean; children: ReactNode }) {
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

export function VerificacaoOficial() {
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
        <CardTitle className="text-lg">Confira se é oficial antes de clicar ou pagar</CardTitle>
        <CardDescription>
          Cole o link, o código do comunicado (IDT-XXXX-XXXX) ou o endereço da carteira que você
          recebeu. A resposta sai do registro assinado e da blockchain.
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

export function VerificacaoAssinatura() {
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
        <CardTitle className="text-lg">Entenda a transação antes de assinar</CardTitle>
        <CardDescription>
          Traduzimos o que a carteira pede para você assinar: o que sai, para quem e com qual risco.
          Use o hash de uma transação da Sepolia ou o destino e os dados que a carteira mostra.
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
