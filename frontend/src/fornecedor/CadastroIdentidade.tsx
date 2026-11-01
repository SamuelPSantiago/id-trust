import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  IconeAtualizar,
  IconeCelular,
  IconeEmail,
  IconeLinkExterno,
} from '../compartilhado/icones/icones';
import { ErroApi } from '../compartilhado/api';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { SeloVerificado } from '../compartilhado/SeloVerificado';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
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
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Dados da empresa e do representante</CardTitle>
        <CardDescription>
          Usamos o CNPJ para buscar a razão social na Receita Federal.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleEnviar} className="flex flex-col gap-6">
        <CardContent className="grid gap-5">
          <Campo id="cnpj" rotulo="CNPJ da empresa">
            <Input
              id="cnpj"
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
              <Label
                htmlFor="canal-email"
                className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
              >
                <RadioGroupItem id="canal-email" value="email" />
                <IconeEmail className="size-4" />
                E-mail
              </Label>
              <Label
                htmlFor="canal-telefone"
                className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
              >
                <RadioGroupItem id="canal-telefone" value="telefone" />
                <IconeCelular className="size-4" />
                Celular
              </Label>
            </RadioGroup>
          </div>
          <div className="grid gap-2">
            <Campo
              id="destino"
              rotulo={
                canalTipo === 'email' ? 'E-mail para confirmação' : 'Celular para confirmação'
              }
            >
              <Input
                id="destino"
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
        </CardContent>
        <CardFooter className="justify-end border-t">
          <Button type="submit" disabled={criar.isPending}>
            {criar.isPending ? 'Enviando…' : 'Criar a identidade'}
          </Button>
        </CardFooter>
      </form>
    </Card>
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
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Confirme o canal</CardTitle>
        <CardDescription>
          Enviamos um código para{' '}
          <span className="text-foreground font-medium">{cadastro.canal_destino}</span>.
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleConfirmar} className="flex flex-col gap-6">
        <CardContent className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="codigo">Código de 6 dígitos</Label>
            <Input
              id="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              className="h-12 max-w-48 text-center font-mono text-xl tracking-[0.5em] md:text-xl"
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
        </CardContent>
        <CardFooter className="flex-wrap gap-2 border-t">
          <Button type="submit" disabled={confirmar.isPending}>
            Confirmar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleReenviar}
            disabled={reenviar.isPending}
          >
            <IconeAtualizar />
            Reenviar código
          </Button>
          <Button asChild variant="link" className="ml-auto">
            <Link to="/caixa-de-saida" target="_blank">
              Abrir a caixa de saída
              <IconeLinkExterno />
            </Link>
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}

export function CadastroIdentidade() {
  // 1. Hooks
  const { data: cadastro, isPending, error } = useCadastroEmAndamento();

  // 4. Render
  if (isPending) return <p className="text-muted-foreground">Carregando…</p>;
  if (error) return <MensagemErro erro={error} />;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Criar a identidade da empresa</h1>
        {cadastro && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-muted-foreground font-medium">{cadastro.razao_social}</p>
            <SeloVerificado status={cadastro.status} />
          </div>
        )}
      </div>
      {cadastro === null ? (
        <FormularioCadastro />
      ) : cadastro.canal_confirmado && cadastro.status !== 'em_revisao' && !cadastro.tem_fator ? (
        <ProtecaoAcesso cadastro={cadastro} />
      ) : cadastro.canal_confirmado ? (
        <VerificacaoIdentidade cadastro={cadastro} />
      ) : (
        <EtapaCodigo cadastro={cadastro} />
      )}
    </div>
  );
}
