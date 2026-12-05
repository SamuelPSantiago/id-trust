import { useQuery } from '@tanstack/react-query';
import { type ReactNode } from 'react';
import { Link } from 'react-router';
import linaRosto from '../assets/lina/lina-rosto.webp';
import { api } from '../compartilhado/api';
import {
  IconeCarteira,
  IconeEmpresa,
  IconeEscudo,
  IconeSetaDireita,
  IconeTrilha,
} from '../compartilhado/icones/IconesLinha';
import { TituloPagina } from '../compartilhado/TituloPagina';
import { cn } from '../compartilhado/ui/utils';
import { useCadastroEmAndamento } from './useCadastroIdentidade';
import { useIntegracoes } from './useIntegracoes';
import { useVerificacoes } from './useVerificacaoIdentidade';

const CONFERENCIAS = ['Boleto', 'Conta', 'Link', 'Perfil', 'Carteira', 'Comunicado', 'Transação'];

function Saudacao({ empresa, ativa }: { empresa: string; ativa: boolean }) {
  return (
    <div className="flex items-center gap-5">
      <img
        src={linaRosto}
        alt=""
        className="border-border size-20 shrink-0 rounded-full border bg-[#eae6dc]"
      />
      <div className="grid gap-1">
        <p className="text-[21px] leading-snug tracking-[-0.018em]">Oi! Que bom te ver por aqui.</p>
        <p className="text-muted-foreground text-[14.5px] leading-relaxed">
          {ativa
            ? `A identidade da ${empresa} está ativa. Confira o que recebe antes de pagar e diga quais canais são seus.`
            : 'A identidade ainda não está ativa. Em Identidade você vê o que falta para liberar o resto.'}
        </p>
      </div>
    </div>
  );
}

function Bloco({
  para,
  Icone,
  titulo,
  texto,
  children,
}: {
  para: string;
  Icone: typeof IconeEmpresa;
  titulo: string;
  texto: string;
  children?: ReactNode;
}) {
  return (
    <Link
      to={para}
      className="group border-border bg-card hover:bg-muted/60 grid content-start gap-5 border p-6 transition-colors sm:p-7"
    >
      <div className="flex items-start justify-between">
        <span className="bg-muted grid size-11 place-items-center">
          <Icone className="size-5" aria-hidden />
        </span>
        <IconeSetaDireita className="text-muted-foreground group-hover:text-foreground size-5 transition-transform group-hover:translate-x-1" />
      </div>
      <div className="grid gap-1.5">
        <span className="text-[19px] leading-snug tracking-[-0.018em]">{titulo}</span>
        <span className="text-muted-foreground text-sm leading-relaxed">{texto}</span>
      </div>
      {children && <div className="flex flex-wrap gap-1.5">{children}</div>}
    </Link>
  );
}

// Com `ativo`, um ponto mostra o estado (aceso = pronto); sem ele, é só um rótulo.
function Marcador({ ativo, children }: { ativo?: boolean; children: ReactNode }) {
  return (
    <span className="border-border inline-flex items-center gap-1.5 border px-2 py-0.5 text-xs">
      {ativo !== undefined && (
        <span
          aria-hidden
          className={cn('size-1.5 rounded-full', ativo ? 'bg-brand' : 'bg-muted-foreground/40')}
        />
      )}
      {children}
    </span>
  );
}

export function InicioPainel() {
  // 1. Hooks
  const cadastro = useCadastroEmAndamento().data!;
  const verificacoes = useVerificacoes(cadastro.id);
  const ativa = cadastro.status === 'ativa';
  const integracoes = useIntegracoes();
  const canais = useQuery({
    queryKey: ['oficial', 'canais'],
    queryFn: () => api.get<unknown[]>('/oficial/canais'),
    enabled: ativa,
  });
  const totalCanais = canais.data?.length ?? 0;
  const camadas = verificacoes.data?.camadas ?? [];
  const aprovadas = camadas.filter((c) => c.resultado === 'aprovada').length;
  const webhook = (destino: 'erp' | 'crm') =>
    !!integracoes.data?.webhooks.some((w) => w.destino === destino);

  // 4. Render
  return (
    <div className="grid gap-12">
      <TituloPagina titulo="Início" />
      <Saudacao empresa={cadastro.razao_social} ativa={ativa} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Bloco
          para="/painel/validar"
          Icone={IconeEscudo}
          titulo="Validar"
          texto="Confira o que recebeu antes de pagar ou assinar."
        >
          {CONFERENCIAS.map((c) => (
            <Marcador key={c}>{c}</Marcador>
          ))}
        </Bloco>
        <Bloco
          para="/painel/canais"
          Icone={IconeTrilha}
          titulo="Canais oficiais"
          texto="Sites, perfis, carteiras e comunicados que são da empresa."
        >
          <Marcador ativo={totalCanais > 0}>
            {totalCanais === 0
              ? 'Nenhum canal ainda'
              : `${totalCanais} ${totalCanais === 1 ? 'canal cadastrado' : 'canais cadastrados'}`}
          </Marcador>
        </Bloco>
        <Bloco
          para="/painel/identidade"
          Icone={IconeEmpresa}
          titulo="Identidade"
          texto="Cada camada, a fonte oficial e quando foi verificada."
        >
          <Marcador ativo={camadas.length > 0 && aprovadas === camadas.length}>
            {aprovadas} de {camadas.length} aprovadas
          </Marcador>
        </Bloco>
        <Bloco
          para="/painel/integracoes"
          Icone={IconeCarteira}
          titulo="Integrações"
          texto="Leve a verificação à API, ao ERP e ao CRM."
        >
          <Marcador ativo={!!integracoes.data?.chave_api}>API</Marcador>
          <Marcador ativo={webhook('erp')}>ERP</Marcador>
          <Marcador ativo={webhook('crm')}>CRM</Marcador>
        </Bloco>
      </div>
    </div>
  );
}
