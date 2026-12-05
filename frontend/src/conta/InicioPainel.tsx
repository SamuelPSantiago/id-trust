import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import linaRosto from '../assets/lina/lina-rosto.webp';
import { api } from '../compartilhado/api';
import {
  IconeAlerta,
  IconeAprovado,
  IconeBanco,
  IconeCarteira,
  IconeCirculo,
  IconeEmpresa,
  IconeEscudo,
  IconeRosto,
  IconeSetaDireita,
  IconeSocios,
  IconeTrilha,
} from '../compartilhado/icones/IconesLinha';
import { TituloPagina } from '../compartilhado/TituloPagina';
import { Button } from '../compartilhado/ui/button';
import { cn } from '../compartilhado/ui/utils';
import { CartaoIdentidade } from './CartaoIdentidade';
import { useCadastroEmAndamento } from './useCadastroIdentidade';
import { useDemo } from './useDemo';
import { useIntegracoes } from './useIntegracoes';
import {
  useVerificacoes,
  type CamadaSaida,
  type CamadaVerificacao,
} from './useVerificacaoIdentidade';

// Valores conferidos contra o seed (`seed --cenarios`) e os casos do Laboratório.
const LINHA_BOLETO = '00191.23454 67890.123457 67890.123457 1 17510000150075';
const TOKEN = '0x1d7e0c3b9a8f7e6d5c4b3a2f1e0d9c8b7a6f5e4d';
const APROVACAO_ILIMITADA =
  '0x095ea7b3000000000000000000000000bad0000000000000000000000000000000c0ffee' + 'f'.repeat(64);

interface Exemplo {
  campo: string;
  valor: string;
}

interface Passo {
  titulo: string;
  para: string;
  exemplos: Exemplo[];
  esperado: string;
}

const ROTEIRO: Passo[] = [
  {
    titulo: 'Boleto adulterado',
    para: '/painel/validar?aba=boleto',
    exemplos: [
      { campo: 'CNPJ do fornecedor', valor: '11.222.333/0001-81' },
      { campo: 'Linha digitável', valor: LINHA_BOLETO },
      { campo: 'CNPJ do beneficiário', valor: '55.666.777/0001-81' },
    ],
    esperado:
      'Sem o CNPJ do beneficiário, o boleto confere. Com ele, o resultado é diverge: o boleto foi adulterado.',
  },
  {
    titulo: 'Chave Pix do fornecedor',
    para: '/painel/validar?aba=conta',
    exemplos: [
      { campo: 'CNPJ do fornecedor', valor: '11.222.333/0001-81' },
      { campo: 'Chave Pix', valor: 'ed45202d-14de-4ada-932f-b738064e6595' },
    ],
    esperado: 'Confere: a chave é a que o fornecedor verificou.',
  },
  {
    titulo: 'Link oficial ou falso',
    para: '/painel/validar?aba=link',
    exemplos: [
      { campo: 'Oficial', valor: 'https://idtrust.kaibeapp.com/entrar' },
      { campo: 'Falso', valor: 'https://1dtrust.kaibeapp.com/entrar' },
    ],
    esperado: 'O primeiro aparece como oficial, com a empresa dona. O segundo, como imitação.',
  },
  {
    titulo: 'Comunicado com código',
    para: '/painel/validar?aba=comunicado',
    exemplos: [
      { campo: 'Oficial', valor: 'IDT-9B2N-4T7C' },
      { campo: 'Inventado', valor: 'IDT-0000-0000' },
    ],
    esperado: 'Código cadastrado pela empresa é reconhecido; o inventado, não.',
  },
  {
    titulo: 'Antes de assinar',
    para: '/painel/validar?aba=assinar',
    exemplos: [
      { campo: 'Contrato de destino', valor: TOKEN },
      { campo: 'Dados (calldata)', valor: APROVACAO_ILIMITADA },
    ],
    esperado: 'Risco perigo: é uma aprovação ilimitada para uma carteira desconhecida.',
  },
  {
    titulo: 'Cadastrar um canal oficial',
    para: '/painel/canais',
    exemplos: [{ campo: 'Site', valor: 'https://loja.exemplo.com.br' }],
    esperado:
      'A mudança pede confirmação. Use o código de demonstração que aparece na janela e depois confira o site no Validar.',
  },
  {
    titulo: 'Todos os casos de uma vez',
    para: '/painel/laboratorio',
    exemplos: [],
    esperado: 'O Laboratório roda os casos legítimos e de golpe e mostra o placar de acertos.',
  },
];

function Copiavel({ campo, valor }: Exemplo) {
  // 1. Hooks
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
    <div className="grid gap-1">
      <span className="text-muted-foreground text-xs">{campo}</span>
      <div className="bg-muted flex min-w-0 items-center gap-1 py-1 pr-1 pl-3">
        <code className="min-w-0 flex-1 truncate font-mono text-xs" title={valor}>
          {valor}
        </code>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-3"
          onClick={handleCopiar}
          aria-label={`Copiar ${campo}`}
        >
          {copiado ? 'Copiado' : 'Copiar'}
        </Button>
      </div>
    </div>
  );
}

function Roteiro() {
  return (
    <section aria-labelledby="titulo-roteiro" className="grid gap-6">
      <div className="grid gap-2">
        <h2 id="titulo-roteiro" className="text-[21px] leading-snug tracking-[-0.018em]">
          Roteiro de teste
        </h2>
        <p className="text-muted-foreground max-w-[64ch] text-[14.5px] leading-relaxed">
          Exemplos prontos para conferir cada função. Copie os valores, abra a tela indicada e
          compare com o resultado esperado.
        </p>
      </div>
      <ol className="grid gap-4 md:grid-cols-2">
        {ROTEIRO.map(({ titulo, para, exemplos, esperado }, i) => (
          <li
            key={titulo}
            className="border-border bg-card grid content-start gap-4 border p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <span className="text-[17px] leading-snug">
                <span className="glina-serifa-sm mr-3 text-[#a0805a]">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {titulo}
              </span>
              <Link
                to={para}
                className="group glina-rotulo text-foreground inline-flex items-center gap-2"
              >
                Abrir
                <IconeSetaDireita className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
            {exemplos.length > 0 && (
              <div className="grid gap-3">
                {exemplos.map((exemplo) => (
                  <Copiavel key={exemplo.campo} {...exemplo} />
                ))}
              </div>
            )}
            <p className="text-muted-foreground text-sm leading-relaxed">{esperado}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const CAMADAS: { camada: CamadaVerificacao; rotulo: string; Icone: typeof IconeEmpresa }[] = [
  { camada: 'empresa', rotulo: 'Empresa ativa na Receita', Icone: IconeEmpresa },
  { camada: 'cpf_no_qsa', rotulo: 'Representante no QSA', Icone: IconeSocios },
  { camada: 'prova_de_vida', rotulo: 'Prova de vida', Icone: IconeRosto },
  { camada: 'titularidade', rotulo: 'Conta em nome do CNPJ', Icone: IconeBanco },
];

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

function Camadas({ camadas }: { camadas: CamadaSaida[] }) {
  const aprovadas = camadas.filter((c) => c.resultado === 'aprovada').length;
  return (
    <section
      aria-label="Camadas de verificação"
      className="border-border bg-card grid content-start gap-6 border p-6 sm:p-8"
    >
      <div className="grid gap-1">
        <p className="glina-serifa-sm text-[#a0805a]">Verificação</p>
        <p className="text-[38px] leading-none tracking-[-0.028em] tabular-nums">
          {aprovadas}
          <span className="text-muted-foreground text-[21px]"> de {CAMADAS.length}</span>
        </p>
        <p className="text-muted-foreground text-sm">camadas aprovadas na fonte oficial</p>
      </div>
      <ul className="grid gap-3">
        {CAMADAS.map(({ camada, rotulo, Icone }) => {
          const resultado = camadas.find((c) => c.camada === camada)?.resultado;
          return (
            <li key={camada} className="flex items-center gap-3 text-sm">
              <Icone className="text-muted-foreground size-5 shrink-0" aria-hidden />
              <span className="flex-1">{rotulo}</span>
              {resultado === 'aprovada' ? (
                <IconeAprovado className="text-brand size-5" aria-label="Aprovada" />
              ) : resultado === 'reprovada' ? (
                <IconeAlerta className="text-destructive size-5" aria-label="Reprovada" />
              ) : (
                <IconeCirculo className="text-muted-foreground size-5" aria-label="Pendente" />
              )}
            </li>
          );
        })}
      </ul>
    </section>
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
  const demo = useDemo().data;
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
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <CartaoIdentidade cadastro={cadastro} ativadaEm={verificacoes.data?.ativada_em} />
        <Camadas camadas={camadas} />
      </div>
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
          <Marcador ativo={aprovadas === CAMADAS.length}>
            {aprovadas} de {CAMADAS.length} aprovadas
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
      {demo && ativa && <Roteiro />}
    </div>
  );
}
