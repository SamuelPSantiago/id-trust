import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ErroApi } from '../compartilhado/api';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import {
  BOTAO_TELA_CHEIA as BOTAO,
  CAMPO_TELA_CHEIA as CAMPO,
  LINK_TELA_CHEIA,
  TelaCheia,
} from '../compartilhado/TelaCheia';
import { Button } from '../compartilhado/ui/button';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { useCadastrarPagador } from './useAcessoPagador';

export function CadastroPagador() {
  // 1. Hooks
  const navigate = useNavigate();
  const cadastrar = useCadastrarPagador();
  const [cnpj, setCnpj] = useState('');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const erro = cadastrar.error;

  // 2. Handlers
  function handleEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    cadastrar.mutate(
      { cnpj: somenteDigitos(cnpj), nome, email, senha },
      { onSuccess: () => void navigate('/pagador') },
    );
  }

  // 4. Render
  return (
    <TelaCheia
      titulo="Cadastrar o pagador"
      subtitulo="Busque e vincule fornecedores com identidade verificada."
      rodape={
        <>
          Já tem acesso?{' '}
          <Link to="/pagador/entrar" className={LINK_TELA_CHEIA}>
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={handleEnviar} className="grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="cnpj-pagador">CNPJ da empresa</Label>
          <Input
            id="cnpj-pagador"
            className={CAMPO}
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            placeholder="00.000.000/0000-00"
            inputMode="numeric"
            autoComplete="off"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="nome-pagador">Nome da empresa</Label>
          <Input
            id="nome-pagador"
            className={CAMPO}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="organization"
            minLength={2}
            maxLength={200}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email-pagador">Seu e-mail</Label>
          <Input
            id="email-pagador"
            type="email"
            className={CAMPO}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="senha-pagador">Senha (mínimo de 8 caracteres)</Label>
          <Input
            id="senha-pagador"
            type="password"
            className={CAMPO}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            required
          />
        </div>
        {erro && (
          <MensagemErro erro={erro}>
            {erro instanceof ErroApi && erro.codigo === 'dados_invalidos'
              ? 'Confira o CNPJ e o e-mail.'
              : undefined}
          </MensagemErro>
        )}
        <Button type="submit" className={BOTAO} disabled={cadastrar.isPending}>
          Cadastrar
        </Button>
      </form>
    </TelaCheia>
  );
}
