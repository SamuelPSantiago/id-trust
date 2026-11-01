import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { MensagemErro } from '../compartilhado/MensagemErro';
import {
  BOTAO_TELA_CHEIA as BOTAO,
  CAMPO_TELA_CHEIA as CAMPO,
  LINK_TELA_CHEIA,
  TelaCheia,
} from '../compartilhado/TelaCheia';
import { Alert, AlertDescription } from '../compartilhado/ui/alert';
import { Button } from '../compartilhado/ui/button';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { useEntrarPagador, type LoginPagador } from './useAcessoPagador';

function mensagemDoMotivo({ motivo, bloqueado_ate }: LoginPagador): string {
  if (motivo === 'credenciais_invalidas') return 'E-mail ou senha inválidos.';
  if (!bloqueado_ate) return 'Muitas tentativas. Tente de novo mais tarde.';
  const horario = new Date(bloqueado_ate).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Muitas tentativas. Tente de novo a partir das ${horario}.`;
}

export function EntrarPagador() {
  // 1. Hooks
  const navigate = useNavigate();
  const entrar = useEntrarPagador();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const resultado = entrar.data;

  // 2. Handlers
  function handleEntrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    entrar.mutate(
      { email, senha },
      {
        onSuccess: (r) => {
          if (r.autenticado) void navigate('/pagador');
          else setSenha('');
        },
      },
    );
  }

  // 4. Render
  return (
    <TelaCheia
      titulo="Entrar no painel"
      subtitulo="Acesse o painel do pagador com o seu e-mail."
      rodape={
        <>
          Ainda não tem acesso?{' '}
          <Link to="/pagador/cadastro" className={LINK_TELA_CHEIA}>
            Cadastrar o pagador
          </Link>
        </>
      }
    >
      <form onSubmit={handleEntrar} className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="email-login-pagador">E-mail</Label>
          <Input
            id="email-login-pagador"
            type="email"
            className={CAMPO}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="username"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="senha-login-pagador">Senha</Label>
          <Input
            id="senha-login-pagador"
            type="password"
            className={CAMPO}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        {resultado?.motivo && (
          <Alert variant="destructive">
            <AlertDescription>{mensagemDoMotivo(resultado)}</AlertDescription>
          </Alert>
        )}
        {entrar.error && <MensagemErro erro={entrar.error} />}
        <Button type="submit" className={BOTAO} disabled={entrar.isPending}>
          Entrar
        </Button>
      </form>
    </TelaCheia>
  );
}
