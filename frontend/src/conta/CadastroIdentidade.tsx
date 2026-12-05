import fotoCadastro from '../assets/fotos/cadastro-armazem.webp';
import { AvisoContasDemo } from './AvisoContasDemo';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { IconeAtualizar, IconeCelular, IconeEmail } from '../compartilhado/icones/icones';
import { ErroApi } from '../compartilhado/api';
import {
  BOTAO_TELA_CHEIA as BOTAO,
  CAMPO_TELA_CHEIA as CAMPO,
  LINK_TELA_CHEIA,
  TelaCheia,
} from '../compartilhado/TelaCheia';
import { LinaDica } from '../compartilhado/Lina';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
import { Button } from '../compartilhado/ui/button';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { RadioGroup, RadioGroupItem } from '../compartilhado/ui/radio-group';
import {
  useCadastroEmAndamento,
  useConfirmarCanal,
  useCriarIdentidade,
  useReenviarCodigo,
  type CadastroIdentidade as Cadastro,
  type ConfirmacaoCanal,
  type TipoCanal,
} from './useCadastroIdentidade';
import { ProtecaoAcesso } from './ProtecaoAcesso';
import { useSair } from './useAcesso';
import { VerificacaoIdentidade } from './VerificacaoIdentidade';

const ROTULOS_CAMPOS: Record<string, string> = {
  cnpj: 'CNPJ',
  nome: 'Nome',
  cpf: 'CPF',
  email: 'E-mail',
  canal_tipo: 'Confirmar por',
  canal_destino: 'Destino',
};

function camposInvalidos(erro: unknown): string[] {
  if (!(erro instanceof ErroApi) || !Array.isArray(erro.detalhes)) return [];
  return erro.detalhes.flatMap((detalhe: unknown) => {
    if (typeof detalhe !== 'object' || detalhe === null || !('campo' in detalhe)) return [];
    return [String(detalhe.campo)];
  });
}

function mensagemDoMotivo(confirmacao: ConfirmacaoCanal): string {
  switch (confirmacao.motivo) {
    case 'codigo_incorreto':
      return confirmacao.tentativas_restantes === 1
        ? 'Código incorreto. Resta 1 tentativa.'
        : `Código incorreto. Restam ${confirmacao.tentativas_restantes} tentativas.`;
    case 'codigo_expirado':
      return 'O código expirou. Peça um novo.';
    case 'tentativas_esgotadas':
      return 'Tentativas esgotadas. Peça um novo código.';
    default:
      return 'Peça um novo código.';
  }
}

const OPCAO_CANAL =
  'ic-trigger has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand/5 has-[:focus-visible]:ring-ring/30 h-11 cursor-pointer justify-center rounded-xl border px-3 font-normal transition-colors has-[:focus-visible]:ring-[2px]';

function Campo({ id, rotulo, children }: { id: string; rotulo: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}

function FormularioCadastro() {
  // 1. Hooks
  const criar = useCriarIdentidade();
  const [cnpj, setCnpj] = useState('');
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [canalTipo, setCanalTipo] = useState<TipoCanal>('email');
  const [destino, setDestino] = useState('');
  const campos = camposInvalidos(criar.error);

  // 2. Handlers
  function handleEmail(valor: string) {
    // O destino acompanha o e-mail até a pessoa editá-lo.
    if (canalTipo === 'email' && destino === email) setDestino(valor);
    setEmail(valor);
  }

  function handleCanal(tipo: TipoCanal) {
    setCanalTipo(tipo);
    setDestino(tipo === 'email' ? email : '');
  }

  function handleEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    criar.mutate({
      cnpj: somenteDigitos(cnpj),
      nome,
      cpf: somenteDigitos(cpf),
      email,
      canal_tipo: canalTipo,
      canal_destino: canalTipo === 'telefone' ? somenteDigitos(destino) : destino,
    });
  }

  // 4. Render
  return (
    <form onSubmit={handleEnviar} className="grid gap-5">
      <Campo id="cnpj" rotulo="CNPJ da empresa">
        <Input
          id="cnpj"
          className={CAMPO}
          aria-invalid={campos.includes('cnpj')}
          value={cnpj}
          onChange={(e) => setCnpj(e.target.value)}
          placeholder="00.000.000/0000-00"
          inputMode="numeric"
          autoComplete="off"
          required
        />
      </Campo>
      <div className="grid gap-5 sm:grid-cols-2">
        <Campo id="nome" rotulo="Seu nome">
          <Input
            id="nome"
            className={CAMPO}
            aria-invalid={campos.includes('nome')}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="name"
            maxLength={200}
            required
          />
        </Campo>
        <Campo id="cpf" rotulo="Seu CPF">
          <Input
            id="cpf"
            className={CAMPO}
            aria-invalid={campos.includes('cpf')}
            value={cpf}
            onChange={(e) => setCpf(e.target.value)}
            placeholder="000.000.000-00"
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </Campo>
      </div>
      <Campo id="email" rotulo="Seu e-mail">
        <Input
          id="email"
          className={CAMPO}
          aria-invalid={campos.includes('email')}
          type="email"
          value={email}
          onChange={(e) => handleEmail(e.target.value)}
          placeholder="voce@empresa.com.br"
          autoComplete="email"
          required
        />
      </Campo>
      <div className="grid gap-3">
        <Label>Confirmar por</Label>
        <RadioGroup
          value={canalTipo}
          onValueChange={(valor) => handleCanal(valor as TipoCanal)}
          className="grid-cols-2"
        >
          <Label htmlFor="canal-email" className={OPCAO_CANAL}>
            <RadioGroupItem id="canal-email" value="email" className="sr-only" />
            <IconeEmail className="size-4" />
            E-mail
          </Label>
          <Label htmlFor="canal-telefone" className={OPCAO_CANAL}>
            <RadioGroupItem id="canal-telefone" value="telefone" className="sr-only" />
            <IconeCelular className="size-4" />
            Celular
          </Label>
        </RadioGroup>
      </div>
      <div className="grid gap-2">
        <Campo
          id="destino"
          rotulo={canalTipo === 'email' ? 'E-mail para confirmação' : 'Celular para confirmação'}
        >
          <Input
            id="destino"
            className={CAMPO}
            aria-invalid={campos.includes('canal_destino')}
            type={canalTipo === 'email' ? 'email' : 'tel'}
            value={destino}
            onChange={(e) => setDestino(e.target.value)}
            placeholder={canalTipo === 'email' ? 'voce@empresa.com.br' : '(11) 98765-4321'}
            autoComplete={canalTipo === 'email' ? 'email' : 'tel'}
            required
          />
        </Campo>
        <p className="text-muted-foreground text-sm">
          Esse canal fica registrado e será o único usado para confirmar trocas de conta.
        </p>
      </div>
      {criar.error && (
        <MensagemErro erro={criar.error}>
          {campos.length > 0
            ? `Confira: ${campos.map((campo) => ROTULOS_CAMPOS[campo] ?? campo).join(', ')}.`
            : undefined}
        </MensagemErro>
      )}
      <Button type="submit" className={BOTAO} disabled={criar.isPending}>
        {criar.isPending ? 'Enviando…' : 'Criar a identidade'}
      </Button>
    </form>
  );
}

function EtapaCodigo({ cadastro }: { cadastro: Cadastro }) {
  // 1. Hooks
  const confirmar = useConfirmarCanal(cadastro.id);
  const reenviar = useReenviarCodigo(cadastro.id);
  const [codigo, setCodigo] = useState('');

  // 2. Handlers
  function handleConfirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    confirmar.mutate(somenteDigitos(codigo));
  }

  function handleReenviar() {
    confirmar.reset();
    setCodigo('');
    reenviar.mutate();
  }

  // 4. Render
  return (
    <form onSubmit={handleConfirmar} className="grid gap-4">
      <p className="text-muted-foreground text-center text-sm">
        Enviamos um código para{' '}
        <span className="text-foreground font-medium">{cadastro.canal_destino}</span>.
      </p>
      <div className="grid justify-items-center gap-2">
        <Label htmlFor="codigo">Código de 6 dígitos</Label>
        <Input
          id="codigo"
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          className="h-12 max-w-56 rounded-xl text-center font-mono text-xl tracking-[0.5em] md:text-xl"
          placeholder="000000"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </div>
      {confirmar.data && !confirmar.data.confirmado && (
        <Alert variant="destructive">
          <AlertDescription>{mensagemDoMotivo(confirmar.data)}</AlertDescription>
        </Alert>
      )}
      {confirmar.error && <MensagemErro erro={confirmar.error} />}
      {reenviar.error && <MensagemErro erro={reenviar.error} />}
      {reenviar.isSuccess && (
        <Alert role="status">
          <AlertDescription>Enviamos um código novo.</AlertDescription>
        </Alert>
      )}
      <Button type="submit" className={BOTAO} disabled={confirmar.isPending}>
        Confirmar
      </Button>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          variant="ghost"
          onClick={handleReenviar}
          disabled={reenviar.isPending}
        >
          <IconeAtualizar />
          Reenviar código
        </Button>
      </div>
    </form>
  );
}

export function CadastroIdentidade() {
  // 1. Hooks
  const { data: cadastro, isPending, error } = useCadastroEmAndamento();
  const navigate = useNavigate();
  const sair = useSair();

  // 4. Render
  let etapa: ReactNode;
  let dica: string | undefined;
  if (isPending) etapa = <p className="text-muted-foreground text-center">Carregando…</p>;
  else if (error) etapa = <MensagemErro erro={error} />;
  else if (cadastro === null) {
    etapa = (
      <div className="grid gap-5">
        <AvisoContasDemo pagina="cadastro" />
        <FormularioCadastro />
      </div>
    );
    dica = 'Comece pelo CNPJ. Os dados da empresa são conferidos direto na fonte.';
  } else if (cadastro.canal_confirmado && cadastro.status !== 'em_revisao' && !cadastro.tem_fator) {
    etapa = <ProtecaoAcesso cadastro={cadastro} />;
    dica = 'Agora proteja o acesso, para que só a empresa entre no painel.';
  } else if (cadastro.canal_confirmado) {
    etapa = <VerificacaoIdentidade cadastro={cadastro} />;
    dica = 'Cada etapa é conferida na fonte. Acompanhe o resultado logo abaixo.';
  } else {
    etapa = <EtapaCodigo cadastro={cadastro} />;
    dica = 'Digite o código que enviamos para confirmar o contato da empresa.';
  }

  return (
    <TelaCheia
      foto={fotoCadastro}
      enquadramento="50% 30%"
      painel={{
        rotulo: 'Nova identidade',
        frase: 'Uma identidade que todo pagador aceita.',
        apoio: 'Empresa, sócio, prova de vida e conta conferidos na fonte.',
      }}
      titulo="Criar a identidade da empresa"
      subtitulo={
        cadastro ? cadastro.razao_social : 'Verifique uma vez e receba de qualquer pagador.'
      }
      rodape={
        cadastro === null ? (
          <>
            Já tem identidade?{' '}
            <Link to="/entrar" className={LINK_TELA_CHEIA}>
              Entrar
            </Link>
          </>
        ) : (
          cadastro && (
            <button
              type="button"
              onClick={() => sair.mutate(undefined, { onSuccess: () => void navigate('/') })}
              disabled={sair.isPending}
              className={`${LINK_TELA_CHEIA} disabled:opacity-50`}
            >
              Sair
            </button>
          )
        )
      }
    >
      {dica && <LinaDica className="mb-8">{dica}</LinaDica>}
      {etapa}
    </TelaCheia>
  );
}
