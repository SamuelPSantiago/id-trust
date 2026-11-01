import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  IconeAprovado,
  IconeAtualizar,
  IconeBanco,
  IconeChave,
  IconeCirculo,
  IconeEscudo,
  IconeRelogio,
  IconeReprovado,
  IconeSetaDireita,
} from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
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
import { RadioGroup, RadioGroupItem } from '../compartilhado/ui/radio-group';
import { cn } from '../compartilhado/ui/utils';
import type { CadastroIdentidade } from './useCadastroIdentidade';
import {
  useCadastrarContaInicial,
  useFazerProvaDeVida,
  useVerificacoes,
  type CamadaSaida,
  type CamadaVerificacao,
  type ContaInicial,
  type ResultadoVerificacao,
} from './useVerificacaoIdentidade';

const ROTULOS_STATUS: Record<CadastroIdentidade['status'], string> = {
  em_verificacao: 'Em verificação',
  ativa: 'Ativa',
  em_revisao: 'Em revisão',
  suspensa: 'Suspensa',
};

const CORES_STATUS: Record<CadastroIdentidade['status'], string> = {
  em_verificacao: 'bg-amber-50 text-amber-800 border-amber-200',
  ativa: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  em_revisao: 'bg-red-50 text-destructive border-red-200',
  suspensa: 'bg-muted text-muted-foreground',
};

const ROTULOS_CAMADA: Record<CamadaVerificacao, string> = {
  empresa: 'Empresa ativa na Receita Federal',
  cpf_no_qsa: 'Seu CPF no quadro de sócios (QSA)',
  prova_de_vida: 'Prova de vida no gov.br',
  titularidade: 'Conta ou chave Pix em nome do CNPJ',
};

const ROTULOS_RESULTADO: Record<ResultadoVerificacao | 'null', string> = {
  aprovada: 'Aprovada',
  reprovada: 'Reprovada',
  pendente: 'Pendente',
  null: 'Não iniciada',
};

const MOTIVOS_REPROVACAO: Record<CamadaVerificacao, string> = {
  empresa: 'A Receita Federal não informa a empresa como ativa.',
  cpf_no_qsa: 'Seu nome e CPF não constam no quadro de sócios e administradores do CNPJ.',
  prova_de_vida: 'A prova de vida no gov.br foi negada ou cancelada.',
  titularidade: 'A conta ou chave Pix informada não está em nome deste CNPJ.',
};

type TipoConta = ContaInicial['tipo'];

function formatarDataHora(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR');
}

function IconeResultado({ resultado }: { resultado: ResultadoVerificacao | null }) {
  switch (resultado) {
    case 'aprovada':
      return <IconeAprovado className="icone-sucesso size-5 shrink-0" />;
    case 'reprovada':
      return <IconeReprovado className="icone-perigo size-5 shrink-0" />;
    case 'pendente':
      return <IconeRelogio className="icone-aviso size-5 shrink-0" />;
    default:
      return <IconeCirculo className="icone-mono size-5 shrink-0" />;
  }
}

export function ListaCamadas({ camadas }: { camadas: CamadaSaida[] }) {
  return (
    <ul className="divide-y">
      {camadas.map(({ camada, resultado, fonte, verificada_em }) => (
        <li key={camada} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
          <IconeResultado resultado={resultado} />
          <div className="grid gap-0.5">
            <p className="text-sm">
              <span className="font-medium">{ROTULOS_CAMADA[camada]}</span>
              {' — '}
              {ROTULOS_RESULTADO[resultado ?? 'null']}
            </p>
            {fonte && verificada_em && (
              <p className="text-muted-foreground text-xs">
                {fonte} · {formatarDataHora(verificada_em)}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

interface PropsEtapaProvaDeVida {
  pendente: boolean;
  erro: Error | null;
  enviando: boolean;
  onFazer: () => void;
}

function EtapaProvaDeVida({ pendente, erro, enviando, onFazer }: PropsEtapaProvaDeVida) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Prova de vida</CardTitle>
        <CardDescription>
          {pendente
            ? 'A prova de vida ainda está pendente no gov.br. Conclua a validação no aplicativo gov.br e consulte de novo.'
            : 'Vamos pedir ao gov.br a validação facial do representante. O ID trust guarda só o resultado, nunca a imagem.'}
        </CardDescription>
      </CardHeader>
      {erro && (
        <CardContent>
          <MensagemErro erro={erro} />
        </CardContent>
      )}
      <CardFooter className="border-t">
        <Button onClick={onFazer} disabled={enviando}>
          {pendente ? (
            <>
              <IconeAtualizar />
              Consultar de novo
            </>
          ) : (
            'Fazer prova de vida'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

function Campo({ id, rotulo, children }: { id: string; rotulo: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}

interface PropsFormularioConta {
  razaoSocial: string;
  erro: Error | null;
  enviando: boolean;
  onTrocarTipo: () => void;
  onEnviar: (conta: ContaInicial) => void;
}

function FormularioConta({
  razaoSocial,
  erro,
  enviando,
  onTrocarTipo,
  onEnviar,
}: PropsFormularioConta) {
  // 1. Hooks
  const [tipo, setTipo] = useState<TipoConta>('chave_pix');
  const [chave, setChave] = useState('');
  const [banco, setBanco] = useState('');
  const [agencia, setAgencia] = useState('');
  const [numero, setNumero] = useState('');

  // 2. Handlers
  function handleTipo(novo: TipoConta) {
    setTipo(novo);
    onTrocarTipo();
  }

  function handleEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    onEnviar(
      tipo === 'chave_pix'
        ? { tipo, chave: chave.trim() }
        : {
            tipo,
            banco: somenteDigitos(banco),
            agencia: somenteDigitos(agencia),
            numero: numero.replace(/[^0-9Xx-]/g, ''),
          },
    );
  }

  // 4. Render
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Conta para receber pagamentos</CardTitle>
      </CardHeader>
      <form onSubmit={handleEnviar} className="flex flex-col gap-6">
        <CardContent className="grid gap-5">
          <RadioGroup
            value={tipo}
            onValueChange={(valor) => handleTipo(valor as TipoConta)}
            className="grid-cols-2"
          >
            <Label
              htmlFor="conta-chave-pix"
              className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
            >
              <RadioGroupItem id="conta-chave-pix" value="chave_pix" />
              <IconeChave className="size-4" />
              Chave Pix
            </Label>
            <Label
              htmlFor="conta-bancaria"
              className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
            >
              <RadioGroupItem id="conta-bancaria" value="conta" />
              <IconeBanco className="size-4" />
              Conta bancária
            </Label>
          </RadioGroup>
          {tipo === 'chave_pix' ? (
            <Campo id="chave" rotulo="Chave Pix">
              <Input
                id="chave"
                value={chave}
                onChange={(e) => setChave(e.target.value)}
                autoComplete="off"
                maxLength={77}
                required
              />
            </Campo>
          ) : (
            <div className="grid gap-5 sm:grid-cols-3">
              <Campo id="banco" rotulo="Banco (código de 3 dígitos)">
                <Input
                  id="banco"
                  value={banco}
                  onChange={(e) => setBanco(e.target.value)}
                  placeholder="001"
                  inputMode="numeric"
                  pattern="[0-9]{3}"
                  maxLength={3}
                  autoComplete="off"
                  required
                />
              </Campo>
              <Campo id="agencia" rotulo="Agência">
                <Input
                  id="agencia"
                  value={agencia}
                  onChange={(e) => setAgencia(e.target.value)}
                  inputMode="numeric"
                  pattern="[0-9]{1,5}"
                  maxLength={5}
                  autoComplete="off"
                  required
                />
              </Campo>
              <Campo id="numero" rotulo="Número da conta com dígito">
                <Input
                  id="numero"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value)}
                  placeholder="56789-0"
                  maxLength={14}
                  autoComplete="off"
                  required
                />
              </Campo>
            </div>
          )}
          {erro && <MensagemErro erro={erro} />}
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-3 border-t">
          <p className="text-muted-foreground text-sm">
            A conta precisa estar em nome de {razaoSocial}. Se não estiver, a identidade vai para
            revisão e não poderá ser ativada.
          </p>
          <Button type="submit" disabled={enviando} className="self-end">
            {enviando ? 'Enviando…' : 'Cadastrar conta'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function DesfechoAtiva({ ativadaEm }: { ativadaEm: string | null }) {
  return (
    <Card>
      <CardHeader className="grid-cols-[auto_1fr] items-center gap-x-4">
        <IconeEscudo className="icone-sucesso row-span-2 size-10" />
        <CardTitle className="text-xl">Identidade ativa</CardTitle>
        <CardDescription role="status">
          Todas as verificações foram aprovadas
          {ativadaEm && ` em ${formatarDataHora(ativadaEm)}`}. Os pagadores da rede já podem
          vincular a sua empresa.
        </CardDescription>
      </CardHeader>
      <CardFooter className="border-t">
        <Button asChild>
          <Link to="/painel">
            Ir para o painel
            <IconeSetaDireita />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

function DesfechoEmRevisao({ camadas }: { camadas: CamadaSaida[] }) {
  const reprovadas = camadas.filter((camada) => camada.resultado === 'reprovada');
  return (
    <Alert variant="destructive">
      <IconeReprovado />
      <AlertTitle>Identidade em revisão</AlertTitle>
      <AlertDescription>
        <p>
          A identidade ficou em revisão e não pode ser ativada pelo portal. Nenhum pagador a verá
          como ativa.
        </p>
        {reprovadas.length > 0 && (
          <>
            <p className="font-medium">O que reprovou:</p>
            <ul className="list-disc pl-5">
              {reprovadas.map(({ camada }) => (
                <li key={camada}>{MOTIVOS_REPROVACAO[camada]}</li>
              ))}
            </ul>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function VerificacaoIdentidade({ cadastro }: { cadastro: CadastroIdentidade }) {
  // 1. Hooks
  const { data: verificacoes, isPending, error } = useVerificacoes(cadastro.id);
  // As ações ficam aqui, e não nas etapas, para o erro de um 409 sobreviver à troca de etapa.
  const provaDeVida = useFazerProvaDeVida(cadastro.id);
  const cadastrar = useCadastrarContaInicial(cadastro.id);

  // 2. Handlers
  function handleFazerProvaDeVida() {
    cadastrar.reset();
    provaDeVida.mutate();
  }

  function handleCadastrarConta(conta: ContaInicial) {
    provaDeVida.reset();
    cadastrar.mutate(conta);
  }

  // 4. Render
  if (isPending) return <p className="text-muted-foreground">Carregando a verificação…</p>;
  if (error) return <MensagemErro erro={error} />;

  const { status, camadas, ativada_em } = verificacoes;
  function resultadoDe(camada: CamadaVerificacao) {
    return camadas.find((item) => item.camada === camada)?.resultado ?? null;
  }

  // A ordem espelha os 409 da API; o status vem pronto do backend.
  let proximo: ReactNode = null;
  let etapa: 'prova_de_vida' | 'conta' | null = null;
  if (status === 'ativa') {
    proximo = <DesfechoAtiva ativadaEm={ativada_em} />;
  } else if (status === 'em_revisao') {
    proximo = <DesfechoEmRevisao camadas={camadas} />;
  } else if (status === 'em_verificacao') {
    if (resultadoDe('empresa') !== 'aprovada' || resultadoDe('cpf_no_qsa') !== 'aprovada') {
      proximo = (
        <p className="text-muted-foreground text-sm">Aguardando a verificação da empresa.</p>
      );
    } else if (resultadoDe('prova_de_vida') !== 'aprovada') {
      etapa = 'prova_de_vida';
      proximo = (
        <EtapaProvaDeVida
          pendente={resultadoDe('prova_de_vida') === 'pendente'}
          erro={provaDeVida.error}
          enviando={provaDeVida.isPending}
          onFazer={handleFazerProvaDeVida}
        />
      );
    } else if (resultadoDe('titularidade') === null) {
      etapa = 'conta';
      proximo = (
        <FormularioConta
          razaoSocial={cadastro.razao_social}
          erro={cadastrar.error}
          enviando={cadastrar.isPending}
          onTrocarTipo={cadastrar.reset}
          onEnviar={handleCadastrarConta}
        />
      );
    }
  }
  const erroSemEtapa =
    (etapa !== 'prova_de_vida' && provaDeVida.error) || (etapa !== 'conta' && cadastrar.error);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Verificação da identidade</CardTitle>
          <CardDescription>Canal de confirmação: {cadastro.canal_destino}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <p
            role="status"
            className={cn(
              'w-fit rounded-full border px-3 py-1 text-sm font-semibold',
              CORES_STATUS[status],
            )}
          >
            {ROTULOS_STATUS[status]}
          </p>
          <ListaCamadas camadas={camadas} />
        </CardContent>
      </Card>
      {erroSemEtapa && <MensagemErro erro={erroSemEtapa} />}
      {proximo}
    </div>
  );
}
