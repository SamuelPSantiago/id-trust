import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  IconeAprovado,
  IconeAtualizar,
  IconeBanco,
  IconeChave,
  IconeCirculo,
  IconeRelogio,
  IconeReprovado,
  IconeSetaDireita,
} from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import { BOTAO_TELA_CHEIA } from '../compartilhado/TelaCheia';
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
import { Modal } from '../compartilhado/ui/modal';
import { RadioGroup, RadioGroupItem } from '../compartilhado/ui/radio-group';
import type { CadastroIdentidade } from './useCadastroIdentidade';
import {
  useCadastrarContaInicial,
  useFazerProvaDeVida,
  useRefazerEmpresa,
  useVerificacoes,
  type CamadaSaida,
  type CamadaVerificacao,
  type ContaInicial,
  type ResultadoVerificacao,
} from './useVerificacaoIdentidade';

const ROTULOS_CAMADA: Record<CamadaVerificacao, string> = {
  empresa: 'Empresa ativa na Receita Federal',
  cpf_no_qsa: 'Seu CPF no quadro de sócios (QSA)',
  prova_de_vida: 'Prova de vida e documento do representante',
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
  prova_de_vida:
    'A prova de vida foi negada, cancelada ou o documento não traz o CPF do representante.',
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
              {/* O ícone é aria-hidden; o resultado segue para leitores de tela. */}
              <span className="sr-only">: {ROTULOS_RESULTADO[resultado ?? 'null']}</span>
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
  reprovada: boolean;
  erro: Error | null;
  enviando: boolean;
  onFazer: () => void;
}

function EtapaProvaDeVida({ pendente, reprovada, erro, enviando, onFazer }: PropsEtapaProvaDeVida) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Prova de vida</CardTitle>
        <CardDescription>
          {pendente
            ? 'A prova de vida ainda está em análise. Se não concluiu a validação, consulte de novo para retomá-la.'
            : 'Vamos validar um documento com foto e uma selfie ao vivo do representante, conferindo o CPF. O ID trust guarda só o resultado, nunca a imagem.'}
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
          ) : reprovada ? (
            <>
              <IconeAtualizar />
              Fazer prova de vida de novo
            </>
          ) : (
            'Fazer prova de vida'
          )}
        </Button>
      </CardFooter>
    </Card>
  );
}

interface PropsBotaoNovaTentativa {
  rotulo: string;
  erro?: Error | null;
  enviando?: boolean;
  onClick: () => void;
}

function BotaoNovaTentativa({ rotulo, erro, enviando, onClick }: PropsBotaoNovaTentativa) {
  return (
    <div className="grid gap-3">
      {erro && <MensagemErro erro={erro} />}
      <Button onClick={onClick} disabled={enviando} className={BOTAO_TELA_CHEIA}>
        <IconeAtualizar />
        {rotulo}
      </Button>
    </div>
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
            revisão até você cadastrar uma conta em nome do CNPJ.
          </p>
          <Button type="submit" disabled={enviando} className={BOTAO_TELA_CHEIA}>
            {enviando ? 'Enviando…' : 'Cadastrar conta'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

function DesfechoAtiva() {
  return (
    <Button asChild className={BOTAO_TELA_CHEIA}>
      <Link to="/painel">
        Ir para o painel
        <IconeSetaDireita />
      </Link>
    </Button>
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
          A identidade ficou em revisão e nenhum pagador a verá como ativa. Refaça a etapa que
          reprovou para seguir.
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
  const refazerEmpresa = useRefazerEmpresa(cadastro.id);
  const [trocandoConta, setTrocandoConta] = useState(false);

  // 2. Handlers
  function handleRefazerEmpresa() {
    provaDeVida.reset();
    cadastrar.reset();
    refazerEmpresa.mutate();
  }

  function handleFazerProvaDeVida() {
    cadastrar.reset();
    refazerEmpresa.reset();
    provaDeVida.mutate();
  }

  function handleCadastrarConta(conta: ContaInicial) {
    provaDeVida.reset();
    refazerEmpresa.reset();
    cadastrar.mutate(conta, { onSuccess: () => setTrocandoConta(false) });
  }

  function handleFecharModalConta() {
    cadastrar.reset();
    setTrocandoConta(false);
  }

  // 4. Render
  if (isPending) return <p className="text-muted-foreground">Carregando a verificação…</p>;
  if (error) return <MensagemErro erro={error} />;

  const { status, camadas } = verificacoes;
  function resultadoDe(camada: CamadaVerificacao) {
    return camadas.find((item) => item.camada === camada)?.resultado ?? null;
  }

  // A ordem espelha os 409 da API; o status vem pronto do backend.
  let proximo: ReactNode = null;
  // Em revisão, a etapa reprovada volta a aparecer para uma nova tentativa.
  let etapa: 'empresa' | 'prova_de_vida' | 'conta' | null = null;
  if (status === 'ativa') {
    proximo = <DesfechoAtiva />;
  } else if (status === 'em_verificacao' || status === 'em_revisao') {
    if (resultadoDe('empresa') === 'reprovada' || resultadoDe('cpf_no_qsa') === 'reprovada') {
      etapa = 'empresa';
      proximo = (
        <BotaoNovaTentativa
          rotulo={refazerEmpresa.isPending ? 'Consultando…' : 'Consultar de novo'}
          erro={refazerEmpresa.error}
          enviando={refazerEmpresa.isPending}
          onClick={handleRefazerEmpresa}
        />
      );
    } else if (resultadoDe('empresa') !== 'aprovada' || resultadoDe('cpf_no_qsa') !== 'aprovada') {
      proximo = (
        <p className="text-muted-foreground text-sm">Aguardando a verificação da empresa.</p>
      );
    } else if (resultadoDe('prova_de_vida') !== 'aprovada') {
      etapa = 'prova_de_vida';
      proximo = (
        <EtapaProvaDeVida
          pendente={resultadoDe('prova_de_vida') === 'pendente'}
          reprovada={resultadoDe('prova_de_vida') === 'reprovada'}
          erro={provaDeVida.error}
          enviando={provaDeVida.isPending}
          onFazer={handleFazerProvaDeVida}
        />
      );
    } else if (resultadoDe('titularidade') !== 'aprovada') {
      etapa = 'conta';
      const formulario = (
        <FormularioConta
          razaoSocial={cadastro.razao_social}
          erro={cadastrar.error}
          enviando={cadastrar.isPending}
          onTrocarTipo={cadastrar.reset}
          onEnviar={handleCadastrarConta}
        />
      );
      // Conta reprovada: o formulário volta num modal, limpo, quando o representante pede.
      proximo =
        resultadoDe('titularidade') === 'reprovada' ? (
          <>
            <BotaoNovaTentativa
              rotulo="Cadastrar outra conta"
              onClick={() => setTrocandoConta(true)}
            />
            {trocandoConta && (
              <Modal rotulo="Cadastrar outra conta" onFechar={handleFecharModalConta}>
                {formulario}
              </Modal>
            )}
          </>
        ) : (
          formulario
        );
    }
  }
  const erroSemEtapa =
    (etapa !== 'empresa' && refazerEmpresa.error) ||
    (etapa !== 'prova_de_vida' && provaDeVida.error) ||
    (etapa !== 'conta' && cadastrar.error);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Verificação da identidade</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5">
          <ListaCamadas camadas={camadas} />
        </CardContent>
      </Card>
      {erroSemEtapa && <MensagemErro erro={erroSemEtapa} />}
      {status === 'em_revisao' && <DesfechoEmRevisao camadas={camadas} />}
      {proximo}
    </div>
  );
}
