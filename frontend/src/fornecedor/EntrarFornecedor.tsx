import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { IconeChave } from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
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
import { mensagemErroPasskey, suportaPasskey } from '../compartilhado/webauthn';
import {
  useEntrarComPasskey,
  useEntrarComTotp,
  useOpcoesLogin,
  type MotivoLoginTotp,
} from './useAcesso';

function mensagemDoMotivo(motivo: MotivoLoginTotp, bloqueadoAte: string | null): string {
  if (motivo === 'codigo_invalido') return 'CNPJ ou código inválido.';
  if (!bloqueadoAte) return 'Muitas tentativas. Tente de novo mais tarde.';
  const horario = new Date(bloqueadoAte).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Muitas tentativas. Tente de novo a partir das ${horario}.`;
}

export function EntrarFornecedor() {
  // 1. Hooks
  const navigate = useNavigate();
  const opcoesLogin = useOpcoesLogin();
  const entrarComPasskey = useEntrarComPasskey();
  const entrarComTotp = useEntrarComTotp();
  const [cnpj, setCnpj] = useState('');
  const [codigo, setCodigo] = useState('');
  const opcoes = opcoesLogin.data;
  const motivo = entrarComTotp.data?.motivo;

  // 2. Handlers
  function irParaCadastro() {
    void navigate('/fornecedor/cadastro');
  }

  function handleContinuar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    opcoesLogin.mutate(somenteDigitos(cnpj));
  }

  function handleTrocarCnpj() {
    opcoesLogin.reset();
    entrarComPasskey.reset();
    entrarComTotp.reset();
    setCodigo('');
  }

  function handleEntrarComPasskey() {
    if (!opcoes?.opcoes_passkey) return;
    entrarComPasskey.mutate(opcoes.opcoes_passkey, { onSuccess: irParaCadastro });
  }

  function handleEntrarComTotp(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    entrarComTotp.mutate(
      { cnpj: somenteDigitos(cnpj), codigo: somenteDigitos(codigo) },
      {
        onSuccess: (resultado) => {
          if (resultado.autenticado) irParaCadastro();
          else setCodigo('');
        },
      },
    );
  }

  // 4. Render
  return (
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Entrar no portal</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">
            {opcoes ? 'Confirme que é você' : 'Identifique a empresa'}
          </CardTitle>
          <CardDescription>
            {opcoes
              ? `CNPJ ${somenteDigitos(cnpj)}`
              : 'Informe o CNPJ da identidade que você representa.'}
          </CardDescription>
        </CardHeader>
        {!opcoes && (
          <form onSubmit={handleContinuar} className="flex flex-col gap-6">
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="cnpj-login">CNPJ da empresa</Label>
                <Input
                  id="cnpj-login"
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0000-00"
                  inputMode="numeric"
                  autoComplete="off"
                  required
                />
              </div>
              {opcoesLogin.error && <MensagemErro erro={opcoesLogin.error} />}
            </CardContent>
            <CardFooter className="border-t">
              <Button type="submit" disabled={opcoesLogin.isPending}>
                Continuar
              </Button>
            </CardFooter>
          </form>
        )}
        {opcoes?.fator === 'passkey' && (
          <>
            <CardContent className="grid gap-4">
              {suportaPasskey() ? (
                entrarComPasskey.error && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {mensagemErroPasskey(entrarComPasskey.error)}
                    </AlertDescription>
                  </Alert>
                )
              ) : (
                <Alert>
                  <AlertDescription>
                    Este navegador não suporta passkey. Entre de um dispositivo com a sua passkey.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
            <CardFooter className="flex-wrap gap-2 border-t">
              {suportaPasskey() && (
                <Button onClick={handleEntrarComPasskey} disabled={entrarComPasskey.isPending}>
                  <IconeChave />
                  {entrarComPasskey.isPending ? 'Aguardando o navegador…' : 'Entrar com passkey'}
                </Button>
              )}
              <Button variant="link" className="ml-auto" onClick={handleTrocarCnpj}>
                Trocar CNPJ
              </Button>
            </CardFooter>
          </>
        )}
        {opcoes?.fator === 'totp' && (
          <form onSubmit={handleEntrarComTotp} className="flex flex-col gap-6">
            <CardContent className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="codigo-login">Código de 6 dígitos do app autenticador</Label>
                <Input
                  id="codigo-login"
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
              {motivo && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {mensagemDoMotivo(motivo, entrarComTotp.data?.bloqueado_ate ?? null)}
                  </AlertDescription>
                </Alert>
              )}
              {entrarComTotp.error && <MensagemErro erro={entrarComTotp.error} />}
            </CardContent>
            <CardFooter className="flex-wrap gap-2 border-t">
              <Button type="submit" disabled={entrarComTotp.isPending}>
                Entrar
              </Button>
              <Button type="button" variant="link" className="ml-auto" onClick={handleTrocarCnpj}>
                Trocar CNPJ
              </Button>
            </CardFooter>
          </form>
        )}
      </Card>
    </div>
  );
}
