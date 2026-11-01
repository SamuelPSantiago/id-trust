import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  IconeAtualizar,
  IconeCelular,
  IconeEmail,
  IconeLinkExterno,
} from '../compartilhado/icones/icones';
import { ErroApi } from '../compartilhado/api';
import { Vitrine } from '../compartilhado/Vitrine';
import { Logo } from '../compartilhado/Logo';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { SeloVerificado } from '../compartilhado/SeloVerificado';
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

// Estilo dos campos e do botão principal das telas de acesso do mypockt.
const CAMPO = 'h-11 rounded-xl';
const BOTAO = 'h-11 w-full rounded-xl text-base';
const OPCAO_CANAL =
  'ic-trigger has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-brand/5 has-[:focus-visible]:ring-ring/30 h-11 cursor-pointer justify-center rounded-xl border px-3 font-normal transition-colors has-[:focus-visible]:ring-[2px]';

const escalonar = (i: number): CSSProperties => ({ animationDelay: `${0.07 * i}s` });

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
        <Button asChild variant="link">
          <Link to="/caixa-de-saida" target="_blank">
            Abrir a caixa de saída
            <IconeLinkExterno />
          </Link>
        </Button>
      </div>
    </form>
  );
}

export function CadastroIdentidade() {
  // 1. Hooks
  const { data: cadastro, isPending, error } = useCadastroEmAndamento();

  // 4. Render
  let etapa: ReactNode;
  if (isPending) etapa = <p className="text-muted-foreground text-center">Carregando…</p>;
  else if (error) etapa = <MensagemErro erro={error} />;
  else if (cadastro === null) etapa = <FormularioCadastro />;
  else if (cadastro.canal_confirmado && cadastro.status !== 'em_revisao' && !cadastro.tem_fator)
    etapa = <ProtecaoAcesso cadastro={cadastro} />;
  else if (cadastro.canal_confirmado) etapa = <VerificacaoIdentidade cadastro={cadastro} />;
  else etapa = <EtapaCodigo cadastro={cadastro} />;

  return (
    <div className="bg-background grid min-h-screen lg:grid-cols-2">
      <main className="vt-painel flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[480px]">
          <div className="vt-anim vt-fade-up flex justify-center" style={escalonar(0)}>
            <Link to="/" aria-label="Voltar ao início">
              <Logo className="text-2xl" />
            </Link>
          </div>
          <div className="mt-10 text-center">
            <h1
              className="vt-anim vt-fade-up text-[32px] leading-tight font-semibold tracking-tight"
              style={escalonar(1)}
            >
              Criar a identidade da empresa
            </h1>
            <p
              className="vt-anim vt-fade-up text-muted-foreground mt-2 text-base"
              style={escalonar(2)}
            >
              {cadastro ? (
                <span className="inline-flex flex-wrap items-center justify-center gap-2">
                  {cadastro.razao_social}
                  <SeloVerificado status={cadastro.status} />
                </span>
              ) : (
                'Verifique uma vez e receba de qualquer pagador.'
              )}
            </p>
          </div>
          <div className="vt-anim vt-fade-up mt-10" style={escalonar(3)}>
            {etapa}
          </div>
          {cadastro === null && (
            <p
              className="vt-anim vt-fade-up text-foreground/80 mt-6 text-center text-[15px]"
              style={escalonar(4)}
            >
              Já tem identidade?{' '}
              <Link
                to="/fornecedor/entrar"
                className="text-primary hover:text-primary-hover font-medium underline underline-offset-4"
              >
                Entrar
              </Link>
            </p>
          )}
        </div>
      </main>
      <Vitrine />
    </div>
  );
}
