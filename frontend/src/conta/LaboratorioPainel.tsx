import { useQuery } from '@tanstack/react-query';
import { api } from '../compartilhado/api';
import { LinaDica } from '../compartilhado/Lina';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { TituloPagina } from '../compartilhado/TituloPagina';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../compartilhado/ui/card';
import { cn } from '../compartilhado/ui/utils';
import { RISCO, type Risco } from './riscoOficial';
import { Selo } from './VerificacaoOficial';

// Área de demonstração do desafio 10: casos de teste ao vivo e o laboratório de segurança.
// Fica separada do Validar para os dados de teste não se misturarem com o uso real.

interface Caso {
  rotulo: string;
  legitimo: boolean;
  acertou: boolean;
  entrada: { valor?: string; para?: string; dados?: string };
  resultado: { oficial?: boolean; titulo?: string; risco?: Risco; resumo?: string };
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
  contrato: string | null;
}

// Espelha docs/desafio-10/laboratorio.md.
const FALHAS: { gravidade: string; falha: string; situacao: string; corrigida: boolean }[] = [
  {
    gravidade: 'Alta',
    falha: 'Ocupar o CNPJ de outra empresa sem login',
    situacao: 'Limite por IP',
    corrigida: false,
  },
  {
    gravidade: 'Alta',
    falha: 'Chave de API legível no painel sem reautenticação',
    situacao: 'Correção proposta',
    corrigida: false,
  },
  {
    gravidade: 'Média',
    falha: 'Logout não invalida o cookie de sessão',
    situacao: 'Correção proposta',
    corrigida: false,
  },
  {
    gravidade: 'Média',
    falha: 'Reenvio ilimitado do código de confirmação',
    situacao: 'Corrigida + teste',
    corrigida: true,
  },
  {
    gravidade: 'Média',
    falha: 'Empresa não verificada consultava contas de fornecedores',
    situacao: 'Corrigida + teste',
    corrigida: true,
  },
  {
    gravidade: 'Média',
    falha: 'Segredo de exemplo aceito em produção',
    situacao: 'Corrigida + teste',
    corrigida: true,
  },
  {
    gravidade: 'Baixa',
    falha: 'Força bruta e bloqueio do login de terceiros',
    situacao: 'Corrigida + teste',
    corrigida: true,
  },
  {
    gravidade: 'Baixa',
    falha: 'Semente TOTP da demo fixa e sem cabeçalhos anti-clickjacking',
    situacao: 'Documentada',
    corrigida: false,
  },
  {
    gravidade: '—',
    falha: 'Sem limite de requisições (negação de serviço)',
    situacao: 'Corrigida + teste',
    corrigida: true,
  },
];

const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(d, 1))}%`;
const abreviar = (e: string) => `${e.slice(0, 8)}…${e.slice(-6)}`;

function entradaLegivel({ valor, para, dados }: Caso['entrada']): string {
  if (valor) return valor;
  return `${abreviar(para ?? '')} · ${(dados ?? '').slice(0, 10)}…`;
}

function Obtido({ resultado }: { resultado: Caso['resultado'] }) {
  if (resultado.risco)
    return (
      <span
        className={cn(
          'rounded-full px-2.5 py-0.5 text-xs font-medium',
          RISCO[resultado.risco].classe,
        )}
      >
        {RISCO[resultado.risco].rotulo}
      </span>
    );
  return <Selo ok={!!resultado.oficial}>{resultado.oficial ? 'Oficial' : 'Não reconhecido'}</Selo>;
}

function CasosAoVivo({ avaliacao }: { avaliacao: Avaliacao }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Casos legítimos e de golpe, rodados agora</CardTitle>
        <CardDescription>
          As mesmas regras das abas "Isto é oficial?" e "Antes de assinar" do Validar.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div className="grid gap-4 sm:grid-cols-3">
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
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground border-b text-xs">
              <tr>
                <th className="py-2 pr-4 font-normal">Caso</th>
                <th className="py-2 pr-4 font-normal">Esperado</th>
                <th className="py-2 pr-4 font-normal">Entrada</th>
                <th className="py-2 pr-4 font-normal">Resultado</th>
                <th className="py-2 font-normal">Acertou</th>
              </tr>
            </thead>
            <tbody>
              {avaliacao.casos.map((caso) => (
                <tr key={caso.rotulo} className="border-b last:border-0">
                  <td className="py-2.5 pr-4">{caso.rotulo}</td>
                  <td className="text-muted-foreground py-2.5 pr-4">
                    {caso.legitimo ? 'Legítimo' : 'Golpe'}
                  </td>
                  <td className="max-w-[260px] truncate py-2.5 pr-4 font-mono text-xs">
                    {entradaLegivel(caso.entrada)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <Obtido resultado={caso.resultado} />
                  </td>
                  <td className={cn('py-2.5', caso.acertou ? 'text-sucesso' : 'text-destructive')}>
                    {caso.acertou ? 'Sim' : 'Não'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function LaboratorioSeguranca() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Laboratório de segurança</CardTitle>
        <CardDescription>
          Falhas encontradas na nossa própria cópia do sistema, por gravidade. Cada correção tem um
          teste automatizado que repete o ataque. Relatório completo em
          docs/desafio-10/laboratorio.md.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-muted-foreground border-b text-xs">
            <tr>
              <th className="py-2 pr-4 font-normal">Gravidade</th>
              <th className="py-2 pr-4 font-normal">Falha</th>
              <th className="py-2 font-normal">Situação</th>
            </tr>
          </thead>
          <tbody>
            {FALHAS.map((f) => (
              <tr key={f.falha} className="border-b last:border-0">
                <td className="py-2.5 pr-4">{f.gravidade}</td>
                <td className="py-2.5 pr-4">{f.falha}</td>
                <td className={cn('py-2.5', f.corrigida ? 'text-sucesso' : 'text-aviso')}>
                  {f.situacao}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

export function LaboratorioPainel() {
  const avaliacao = useQuery({
    queryKey: ['oficial', 'avaliacao'],
    queryFn: () => api.get<Avaliacao>('/oficial/avaliacao'),
  });
  const registro = useQuery({
    queryKey: ['oficial', 'registro'],
    queryFn: () => api.get<Registro>('/oficial/registro'),
  });

  return (
    <div className="grid grid-cols-1 gap-6">
      <TituloPagina titulo="Laboratório" />
      <LinaDica>
        Aqui fica a demonstração: casos de golpe e legítimos rodando ao vivo, e as falhas que
        encontramos e fechamos no nosso próprio sistema.
      </LinaDica>
      {avaliacao.isError && <MensagemErro erro={avaliacao.error} />}
      {avaliacao.data && <CasosAoVivo avaliacao={avaliacao.data} />}
      <LaboratorioSeguranca />
      {registro.data && (
        <p className="text-muted-foreground text-xs leading-relaxed break-all">
          Registro de canais oficiais assinado pela carteira {abreviar(registro.data.assinante)}{' '}
          (EIP-191), conferível em <code>/api/oficial/registro</code>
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
