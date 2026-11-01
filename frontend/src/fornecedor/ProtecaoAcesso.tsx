import { useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { IconeCelular, IconeChave, IconeDigital } from '../compartilhado/icones/icones';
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
import { useConfirmarTotp, useIniciarTotp, useRegistrarPasskey } from './useAcesso';
import type { CadastroIdentidade } from './useCadastroIdentidade';

interface Props {
  cadastro: CadastroIdentidade;
}

function agruparSegredo(segredo: string): string {
  return segredo.match(/.{1,4}/g)?.join(' ') ?? segredo;
}

export function ProtecaoAcesso({ cadastro }: Props) {
  // 1. Hooks
  const registrarPasskey = useRegistrarPasskey();
  const iniciarTotp = useIniciarTotp();
  const confirmarTotp = useConfirmarTotp();
  const [codigo, setCodigo] = useState('');
  const temPasskey = suportaPasskey();
  const totp = iniciarTotp.data;

  // 2. Handlers
  function handleCriarPasskey() {
    registrarPasskey.mutate();
  }

  function handleUsarApp() {
    iniciarTotp.mutate();
  }

  function handleConfirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    confirmarTotp.mutate(somenteDigitos(codigo));
  }

  // 4. Render
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">Proteja o acesso</CardTitle>
        <CardDescription>
          Escolha como você vai entrar no portal de {cadastro.razao_social}. É com esse fator que
          você volta depois, de qualquer navegador.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {temPasskey ? (
          <div className="grid gap-3 rounded-md border p-4">
            <div className="flex items-center gap-2 font-medium">
              <IconeDigital className="size-4" />
              Passkey <span className="text-muted-foreground text-sm">(recomendado)</span>
            </div>
            <p className="text-muted-foreground text-sm">
              Entre com a biometria ou o PIN do dispositivo, sem senha.
            </p>
            {registrarPasskey.error && (
              <Alert variant="destructive">
                <AlertDescription>{mensagemErroPasskey(registrarPasskey.error)}</AlertDescription>
              </Alert>
            )}
            <div>
              <Button onClick={handleCriarPasskey} disabled={registrarPasskey.isPending}>
                <IconeChave />
                {registrarPasskey.isPending ? 'Aguardando o navegador…' : 'Criar passkey'}
              </Button>
            </div>
          </div>
        ) : (
          <Alert>
            <AlertDescription>Este navegador não suporta passkey.</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-3 rounded-md border p-4">
          <div className="flex items-center gap-2 font-medium">
            <IconeCelular className="size-4" />
            App autenticador
          </div>
          <p className="text-muted-foreground text-sm">
            Use um código de 6 dígitos gerado por um app como Google Authenticator ou Authy.
          </p>
          {iniciarTotp.error && <MensagemErro erro={iniciarTotp.error} />}
          {!totp && (
            <div>
              <Button variant="outline" onClick={handleUsarApp} disabled={iniciarTotp.isPending}>
                Usar app autenticador
              </Button>
            </div>
          )}
        </div>
      </CardContent>
      {totp && (
        <form onSubmit={handleConfirmar} className="flex flex-col gap-6">
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div className="rounded-md border bg-white p-3">
                <QRCodeSVG value={totp.uri} size={160} />
              </div>
              <div className="grid gap-1 text-sm">
                <p className="text-muted-foreground">Ou digite a chave no app:</p>
                <p className="font-mono text-base tracking-wider">{agruparSegredo(totp.segredo)}</p>
              </div>
            </div>
            <p className="text-muted-foreground text-sm">
              Esta chave substitui qualquer outra gerada antes para este cadastro. Se você já tinha
              lido um QR code, leia este de novo no app.
            </p>
            <div className="grid gap-2">
              <Label htmlFor="codigo-totp">Código de 6 dígitos do app</Label>
              <Input
                id="codigo-totp"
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
            {confirmarTotp.error && <MensagemErro erro={confirmarTotp.error} />}
          </CardContent>
          <CardFooter className="border-t">
            <Button type="submit" disabled={confirmarTotp.isPending}>
              Confirmar
            </Button>
          </CardFooter>
        </form>
      )}
    </Card>
  );
}
