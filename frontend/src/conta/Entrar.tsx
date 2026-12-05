import fotoEntrar from '../assets/fotos/entrar-assinatura.webp';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { IconeChave } from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
import {
  BOTAO_TELA_CHEIA as BOTAO,
  CAMPO_TELA_CHEIA as CAMPO,
  LINK_TELA_CHEIA,
  TelaCheia,
} from '../compartilhado/TelaCheia';
import { Button } from '../compartilhado/ui/button';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { mensagemErroPasskey, suportaPasskey } from '../compartilhado/webauthn';
import {
  useEntrarComPasskey,
  useEntrarComTotp,
  useOpcoesLogin,
  type MotivoLoginTotp,
} from './useAcesso';
import { STATUS_DEMO, useDemo } from './useDemo';

function mensagemDoMotivo(motivo: MotivoLoginTotp, bloqueadoAte: string | null): string {
  if (motivo === 'codigo_invalido') return 'CNPJ ou código inválido.';
  if (!bloqueadoAte) return 'Muitas tentativas. Tente de novo mais tarde.';
  const horario = new Date(bloqueadoAte).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Muitas tentativas. Tente de novo a partir das ${horario}.`;
}

export function Entrar() {
  // 1. Hooks
  const navigate = useNavigate();
  const opcoesLogin = useOpcoesLogin();
  const entrarComPasskey = useEntrarComPasskey();
  const entrarComTotp = useEntrarComTotp();
  const [cnpj, setCnpj] = useState('');
  const [codigo, setCodigo] = useState('');
  const [falhaDemo, setFalhaDemo] = useState(false);
  const demo = useDemo().data;
  const opcoes = opcoesLogin.data;
  const motivo = entrarComTotp.data?.motivo;

  // 2. Handlers
  function irParaPainel() {
    void navigate('/painel');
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
    entrarComPasskey.mutate(opcoes.opcoes_passkey, { onSuccess: irParaPainel });
  }

  function handleEntrarComTotp(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    entrarComTotp.mutate(
      { cnpj: somenteDigitos(cnpj), codigo: somenteDigitos(codigo) },
      {
        onSuccess: (resultado) => {
          if (resultado.autenticado) irParaPainel();
          else setCodigo('');
        },
      },
    );
  }

  function handleEntrarDemo(cnpjDemo: string) {
    if (!demo) return;
    setFalhaDemo(false);
    entrarComTotp.mutate(
      { cnpj: cnpjDemo, codigo: demo.codigo },
      {
        onSuccess: (resultado) => {
          if (resultado.autenticado) irParaPainel();
          else setFalhaDemo(true);
        },
      },
    );
  }

  // 4. Render
  return (
    <TelaCheia
      foto={fotoEntrar}
      enquadramento="50% 22%"
      painel={{
        rotulo: 'Acesso da empresa',
        frase: 'Sua identidade, pronta para cada pagamento.',
        apoio: 'Só entra quem tem o fator de acesso cadastrado.',
      }}
      titulo="Entrar no portal"
      subtitulo={
        opcoes
          ? `Confirme que é você · CNPJ ${somenteDigitos(cnpj)}`
          : 'Informe o CNPJ da identidade que você representa.'
      }
      rodape={
        <>
          Ainda não tem identidade?{' '}
          <Link to="/cadastro" className={LINK_TELA_CHEIA}>
            Criar a identidade
          </Link>
        </>
      }
    >
      {!opcoes && (
        <form onSubmit={handleContinuar} className="grid gap-5">
          <div className="grid gap-2">
            <Label htmlFor="cnpj-login">CNPJ da empresa</Label>
            <Input
              id="cnpj-login"
              className={CAMPO}
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              placeholder="00.000.000/0000-00"
              inputMode="numeric"
              autoComplete="off"
              required
            />
          </div>
          {opcoesLogin.error && <MensagemErro erro={opcoesLogin.error} />}
          <Button type="submit" className={BOTAO} disabled={opcoesLogin.isPending}>
            Continuar
          </Button>
        </form>
      )}
      {!opcoes && demo && demo.contas.length > 0 && (
        <section aria-labelledby="titulo-demo" className="border-border grid gap-4 border-t pt-6">
          <div className="grid gap-1">
            <h2 id="titulo-demo" className="glina-serifa-sm text-[#a0805a]">
              Demonstração
            </h2>
            <p className="text-muted-foreground text-sm">
              Entre com uma conta de teste. O código do app autenticador vai junto.
            </p>
          </div>
          <ul className="grid gap-2">
            {demo.contas.map((conta) => (
              <li key={conta.cnpj}>
                <button
                  type="button"
                  onClick={() => handleEntrarDemo(conta.cnpj)}
                  disabled={entrarComTotp.isPending}
                  className="border-border hover:bg-muted grid w-full gap-0.5 rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-60"
                >
                  <span className="text-sm font-medium">{conta.razao_social}</span>
                  <span className="text-muted-foreground text-xs">
                    CNPJ {conta.cnpj} · {STATUS_DEMO[conta.status]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {falhaDemo && (
            <Alert variant="destructive">
              <AlertDescription>
                O código desta janela já foi usado. Tente de novo em alguns segundos.
              </AlertDescription>
            </Alert>
          )}
          {entrarComTotp.error && <MensagemErro erro={entrarComTotp.error} />}
        </section>
      )}
      {opcoes?.fator === 'passkey' && (
        <div className="grid gap-5">
          {suportaPasskey() ? (
            entrarComPasskey.error && (
              <Alert variant="destructive">
                <AlertDescription>{mensagemErroPasskey(entrarComPasskey.error)}</AlertDescription>
              </Alert>
            )
          ) : (
            <Alert>
              <AlertDescription>
                Este navegador não suporta passkey. Entre de um dispositivo com a sua passkey.
              </AlertDescription>
            </Alert>
          )}
          {suportaPasskey() && (
            <Button
              className={BOTAO}
              onClick={handleEntrarComPasskey}
              disabled={entrarComPasskey.isPending}
            >
              <IconeChave />
              {entrarComPasskey.isPending ? 'Aguardando o navegador…' : 'Entrar com passkey'}
            </Button>
          )}
          <Button variant="link" onClick={handleTrocarCnpj}>
            Trocar CNPJ
          </Button>
        </div>
      )}
      {opcoes?.fator === 'totp' && (
        <form onSubmit={handleEntrarComTotp} className="grid gap-5">
          <div className="grid justify-items-center gap-2">
            <Label htmlFor="codigo-login">Código de 6 dígitos do app autenticador</Label>
            <Input
              id="codigo-login"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              className="h-12 max-w-48 rounded-xl text-center font-mono text-xl tracking-[0.5em] md:text-xl"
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
          <Button type="submit" className={BOTAO} disabled={entrarComTotp.isPending}>
            Entrar
          </Button>
          <Button type="button" variant="link" onClick={handleTrocarCnpj}>
            Trocar CNPJ
          </Button>
        </form>
      )}
    </TelaCheia>
  );
}
