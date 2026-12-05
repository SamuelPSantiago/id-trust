import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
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
import { Modal } from '../compartilhado/ui/modal';
import { mensagemErroPasskey, suportaPasskey } from '../compartilhado/webauthn';
import { useSessaoRepresentante } from './useAcesso';
import {
  useElevarComPasskey,
  useElevarComTotp,
  type AcaoSensivel,
  type Elevacao,
  type ResultadoElevacaoTotp,
} from './useReautenticacao';
import { useDemo } from './useDemo';

interface Props {
  acao: AcaoSensivel;
  onElevado: (elevacao: Elevacao) => void;
  onCancelar?: () => void;
}

const MENSAGEM_MOTIVO: Record<NonNullable<ResultadoElevacaoTotp['motivo']>, string> = {
  codigo_invalido: 'Código inválido.',
  bloqueado: 'Muitas tentativas. Tente de novo em 15 minutos.',
};

export function Reautenticacao({ acao, onElevado, onCancelar }: Props) {
  // 1. Hooks
  const { data: sessao, isPending: carregandoSessao, error: erroSessao } = useSessaoRepresentante();
  const elevarComPasskey = useElevarComPasskey();
  const elevarComTotp = useElevarComTotp();
  const [codigo, setCodigo] = useState('');
  const demo = useDemo().data;
  const motivo = elevarComTotp.data?.motivo;
  const enviando = elevarComPasskey.isPending || elevarComTotp.isPending;

  // 2. Handlers
  function handleConfirmarComPasskey() {
    elevarComPasskey.mutate(acao, { onSuccess: onElevado });
  }

  function handleConfirmarComTotp(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    elevarComTotp.mutate(
      { acao, codigo: somenteDigitos(codigo) },
      {
        onSuccess: (resultado) => {
          setCodigo('');
          if (resultado.elevacao) onElevado(resultado.elevacao);
        },
      },
    );
  }

  // Demo: o código das contas do seed vai sozinho; o backend confere o TOTP do mesmo jeito.
  function handleConfirmarDemo() {
    if (!demo) return;
    elevarComTotp.mutate(
      { acao, codigo: demo.codigo },
      { onSuccess: (resultado) => resultado.elevacao && onElevado(resultado.elevacao) },
    );
  }

  // 4. Render
  const botaoCancelar = onCancelar && (
    <Button type="button" variant="link" onClick={onCancelar} disabled={enviando}>
      Cancelar
    </Button>
  );

  // Modal: a confirmação não empurra a página nem some no meio do conteúdo.
  return (
    <Modal rotulo="Confirme que é você" onFechar={onCancelar ?? (() => {})}>
      <Card className="bg-background rounded-none border-t-0 px-6 pt-8 pb-6 text-center shadow-xl sm:px-8">
        <CardHeader className="justify-items-center px-10">
          <CardTitle className="text-xl">Confirme que é você</CardTitle>
          <CardDescription>
            Por segurança, esta ação pede uma nova autenticação. Ela vale por 5 minutos e para uma
            única ação.
          </CardDescription>
        </CardHeader>
        {carregandoSessao ? null : erroSessao ? (
          <CardContent>
            <MensagemErro erro={erroSessao} />
          </CardContent>
        ) : !sessao ? (
          <CardContent className="grid gap-2">
            <Alert>
              <AlertDescription>Sua sessão terminou. Entre de novo.</AlertDescription>
            </Alert>
            <Button asChild variant="link" className="justify-self-center px-0">
              <Link to="/entrar">Entrar no portal</Link>
            </Button>
          </CardContent>
        ) : sessao.fator === 'passkey' ? (
          <>
            <CardContent className="grid gap-4">
              {suportaPasskey() ? (
                elevarComPasskey.error && (
                  <Alert variant="destructive">
                    <AlertDescription>
                      {mensagemErroPasskey(elevarComPasskey.error)}
                    </AlertDescription>
                  </Alert>
                )
              ) : (
                <Alert>
                  <AlertDescription>
                    Este navegador não suporta passkey. Use o dispositivo com a sua passkey.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
            <CardFooter className="flex-wrap justify-center gap-2 border-t">
              {suportaPasskey() && (
                <Button onClick={handleConfirmarComPasskey} disabled={enviando}>
                  <IconeChave />
                  {elevarComPasskey.isPending ? 'Aguardando o navegador…' : 'Confirmar com passkey'}
                </Button>
              )}
              {botaoCancelar}
            </CardFooter>
          </>
        ) : demo ? (
          <>
            <CardContent className="grid gap-4">
              <Alert>
                <AlertDescription>
                  Modo de demonstração: a confirmação é automática. Fora da demo, aqui seria pedido
                  o código de 6 dígitos do app autenticador.
                </AlertDescription>
              </Alert>
              {motivo && (
                <Alert variant="destructive">
                  <AlertDescription>
                    {MENSAGEM_MOTIVO[motivo]}
                    {motivo === 'codigo_invalido' &&
                      ' O código desta janela já foi usado: espere alguns segundos e tente de novo.'}
                  </AlertDescription>
                </Alert>
              )}
              {elevarComTotp.error && <MensagemErro erro={elevarComTotp.error} />}
            </CardContent>
            <CardFooter className="flex-wrap justify-center gap-2 border-t">
              <Button onClick={handleConfirmarDemo} disabled={enviando}>
                Continuar
              </Button>
              {botaoCancelar}
            </CardFooter>
          </>
        ) : (
          <form onSubmit={handleConfirmarComTotp} className="flex flex-col gap-6">
            <CardContent className="grid gap-4">
              <div className="grid justify-items-center gap-2">
                <Label htmlFor="codigo-reautenticacao">
                  Código de 6 dígitos do app autenticador
                </Label>
                <Input
                  id="codigo-reautenticacao"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  className="h-12 max-w-48 text-center font-mono text-xl tracking-[0.5em] md:text-xl"
                  placeholder="000000"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                />
              </div>
              {motivo && (
                <Alert variant="destructive">
                  <AlertDescription>{MENSAGEM_MOTIVO[motivo]}</AlertDescription>
                </Alert>
              )}
              {elevarComTotp.error && <MensagemErro erro={elevarComTotp.error} />}
            </CardContent>
            <CardFooter className="flex-wrap justify-center gap-2 border-t">
              <Button type="submit" disabled={enviando}>
                Confirmar
              </Button>
              {botaoCancelar}
            </CardFooter>
          </form>
        )}
      </Card>
    </Modal>
  );
}
