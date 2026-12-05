import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { api } from '../compartilhado/api';
import { IconeLinkExterno } from '../compartilhado/icones/icones';
import { LinaDica } from '../compartilhado/Lina';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { TituloPagina } from '../compartilhado/TituloPagina';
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
import { PLATAFORMAS, nomePlataforma } from './plataformas';
import { Reautenticacao } from './Reautenticacao';

// Sites, perfis, carteiras e comunicados que a empresa declara como seus. Quem
// recebe um deles em nome da empresa confere na tela Validar.

type TipoCanal = 'site' | 'perfil' | 'carteira' | 'comunicado';

interface Canal {
  id: string;
  tipo: TipoCanal;
  plataforma: string;
  valor: string;
  titulo: string | null;
  criado_em: string;
  transacao: string | null;
}

interface Corpo {
  plataforma?: string;
  valor?: string;
  titulo?: string;
}

type Pendente =
  | { acao: 'adicionar'; corpo: Corpo & { tipo: TipoCanal } }
  | { acao: 'editar'; id: string; corpo: Corpo }
  | { acao: 'remover'; id: string };

const TIPOS: { valor: TipoCanal; rotulo: string; grupo: string; exemplo: string }[] = [
  { valor: 'site', rotulo: 'Site', grupo: 'Sites', exemplo: 'suaempresa.com.br' },
  { valor: 'perfil', rotulo: 'Perfil @', grupo: 'Perfis', exemplo: '@suaempresa' },
  { valor: 'carteira', rotulo: 'Carteira', grupo: 'Carteiras', exemplo: '0x…' },
  {
    valor: 'comunicado',
    rotulo: 'Comunicado',
    grupo: 'Comunicados',
    exemplo: 'Assunto, como "Troca da conta de recebimento"',
  },
];

const CHAVE = ['oficial', 'canais'];

function descrever(canal: Canal) {
  if (canal.tipo === 'perfil') return `${nomePlataforma(canal.plataforma)} · @${canal.valor}`;
  if (canal.tipo === 'comunicado') return `${canal.valor} · ${canal.titulo}`;
  return canal.valor;
}

// Campos do canal: rede social (perfil), valor ou assunto (comunicado).
function CamposCanal({
  tipo,
  corpo,
  onChange,
  prefixo,
}: {
  tipo: TipoCanal;
  corpo: Corpo;
  onChange: (corpo: Corpo) => void;
  prefixo: string;
}) {
  const exemplo = TIPOS.find((t) => t.valor === tipo)!.exemplo;
  const campo = tipo === 'comunicado' ? 'titulo' : 'valor';
  return (
    <div className="flex flex-1 gap-2 max-sm:flex-col">
      {tipo === 'perfil' && (
        <>
          <Label htmlFor={`${prefixo}-plataforma`} className="sr-only">
            Rede social
          </Label>
          <select
            id={`${prefixo}-plataforma`}
            value={corpo.plataforma ?? 'instagram'}
            onChange={(e) => onChange({ ...corpo, plataforma: e.target.value })}
            className="border-input bg-background h-11 rounded-md border px-3 text-sm"
          >
            {PLATAFORMAS.map((p) => (
              <option key={p.valor} value={p.valor}>
                {p.rotulo}
              </option>
            ))}
          </select>
        </>
      )}
      <Label htmlFor={`${prefixo}-valor`} className="sr-only">
        {tipo === 'comunicado' ? 'Assunto do comunicado' : 'Canal'}
      </Label>
      <Input
        id={`${prefixo}-valor`}
        value={corpo[campo] ?? ''}
        maxLength={200}
        onChange={(e) => onChange({ ...corpo, [campo]: e.target.value })}
        placeholder={exemplo}
        className="h-11"
      />
    </div>
  );
}

function Adicionar({
  ocupado,
  onAdicionar,
}: {
  ocupado: boolean;
  onAdicionar: (corpo: Corpo & { tipo: TipoCanal }) => void;
}) {
  const [tipo, setTipo] = useState<TipoCanal>('site');
  const [corpo, setCorpo] = useState<Corpo>({});
  const preenchido = (tipo === 'comunicado' ? corpo.titulo : corpo.valor)?.trim();

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!preenchido) return;
    onAdicionar({
      tipo,
      ...corpo,
      plataforma: tipo === 'perfil' ? (corpo.plataforma ?? 'instagram') : undefined,
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Adicionar canal</CardTitle>
        <CardDescription>
          {tipo === 'comunicado'
            ? 'Escreva o assunto. Geramos um código IDT-XXXX-XXXX: coloque-o no comunicado que você enviar, e quem receber confere aqui.'
            : 'Cada canal é gravado na blockchain com o nome e o CNPJ verificados da sua empresa. Para adicionar, pedimos que você confirme que é você.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={enviar} className="grid gap-4">
          <div role="radiogroup" aria-label="Tipo de canal" className="flex flex-wrap gap-2">
            {TIPOS.map((t) => (
              <button
                key={t.valor}
                type="button"
                role="radio"
                aria-checked={tipo === t.valor}
                onClick={() => {
                  setTipo(t.valor);
                  setCorpo({});
                }}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-sm transition-colors',
                  tipo === t.valor
                    ? 'border-foreground bg-foreground text-background'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.rotulo}
              </button>
            ))}
          </div>
          <div className="flex gap-2 max-sm:flex-col">
            <CamposCanal tipo={tipo} corpo={corpo} onChange={setCorpo} prefixo="novo" />
            <Button type="submit" className="h-11" disabled={ocupado || !preenchido}>
              Adicionar
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function LinhaCanal({
  canal,
  ocupado,
  onSalvar,
  onRemover,
}: {
  canal: Canal;
  ocupado: boolean;
  onSalvar: (corpo: Corpo) => void;
  onRemover: () => void;
}) {
  const [editando, setEditando] = useState<Corpo | null>(null);

  if (editando)
    return (
      <form
        className="flex gap-2 py-3 max-sm:flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          onSalvar(editando);
          setEditando(null);
        }}
      >
        <CamposCanal
          tipo={canal.tipo}
          corpo={editando}
          onChange={setEditando}
          prefixo={`editar-${canal.id}`}
        />
        <Button type="submit" className="h-11" disabled={ocupado}>
          Salvar
        </Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => setEditando(null)}>
          Cancelar
        </Button>
      </form>
    );

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
      <div className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate font-mono text-sm">{descrever(canal)}</span>
        {canal.transacao ? (
          <a
            href={canal.transacao}
            target="_blank"
            rel="noreferrer"
            className="text-muted-foreground inline-flex w-fit items-center gap-1 text-xs underline underline-offset-4"
          >
            Gravado na blockchain <IconeLinkExterno className="size-3" />
          </a>
        ) : (
          <span className="text-muted-foreground text-xs">
            Vale pelo registro assinado; gravação na blockchain pendente
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={ocupado}
          onClick={() =>
            setEditando({
              plataforma: canal.plataforma || undefined,
              valor: canal.valor,
              titulo: canal.titulo ?? undefined,
            })
          }
        >
          Editar
        </Button>
        <Button variant="outline" size="sm" disabled={ocupado} onClick={onRemover}>
          Remover
        </Button>
      </div>
    </div>
  );
}

function Carregando() {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Carregando canais">
      {[0, 1, 2].map((i) => (
        <div key={i} className="bg-muted h-10 animate-pulse rounded-md" />
      ))}
    </div>
  );
}

export function CanaisPainel() {
  // 1. Hooks
  const clienteConsultas = useQueryClient();
  const canais = useQuery({ queryKey: CHAVE, queryFn: () => api.get<Canal[]>('/oficial/canais') });
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const alterar = useMutation({
    mutationFn: (p: Pendente) => {
      if (p.acao === 'adicionar') return api.post<unknown>('/oficial/canais', p.corpo);
      if (p.acao === 'editar') return api.post<unknown>(`/oficial/canais/${p.id}`, p.corpo);
      return api.post<unknown>(`/oficial/canais/${p.id}/remover`);
    },
    onSuccess: () => void clienteConsultas.invalidateQueries({ queryKey: ['oficial'] }),
  });

  // 2. Handlers
  function handleElevado() {
    if (!pendente) return;
    setPendente(null);
    alterar.mutate(pendente);
  }

  // 4. Render
  const ocupado = !!pendente || alterar.isPending;
  return (
    <div className="grid gap-6">
      <TituloPagina titulo="Canais oficiais" />
      <LinaDica>
        Cadastre aqui os sites, perfis, carteiras e comunicados da sua empresa. Quem receber um
        deles confere no Validar e vê o nome e o CNPJ verificados de vocês. O que não estiver aqui
        aparece como não reconhecido.
      </LinaDica>
      {pendente && (
        <Reautenticacao
          acao="gerenciar_canais"
          onElevado={handleElevado}
          onCancelar={() => setPendente(null)}
        />
      )}
      {alterar.error && <MensagemErro erro={alterar.error} />}
      <Adicionar
        ocupado={ocupado}
        onAdicionar={(corpo) => setPendente({ acao: 'adicionar', corpo })}
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Seus canais</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6">
          {canais.isPending && <Carregando />}
          {canais.error && <MensagemErro erro={canais.error} />}
          {canais.data?.length === 0 && (
            <p className="text-muted-foreground text-sm">Nenhum canal cadastrado ainda.</p>
          )}
          {TIPOS.map(({ valor, grupo }) => {
            const doTipo = canais.data?.filter((c) => c.tipo === valor) ?? [];
            if (doTipo.length === 0) return null;
            return (
              <section key={valor} aria-label={grupo}>
                <h3 className="glina-rotulo text-muted-foreground">{grupo}</h3>
                <div className="divide-y">
                  {doTipo.map((canal) => (
                    <LinhaCanal
                      key={canal.id}
                      canal={canal}
                      ocupado={ocupado}
                      onSalvar={(corpo) => setPendente({ acao: 'editar', id: canal.id, corpo })}
                      onRemover={() => setPendente({ acao: 'remover', id: canal.id })}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
