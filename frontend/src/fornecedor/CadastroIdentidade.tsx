import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { ErroApi } from '../compartilhado/api';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import {
  useCadastroEmAndamento,
  useConfirmarCanal,
  useCriarIdentidade,
  useReenviarCodigo,
  type CadastroIdentidade as Cadastro,
  type ConfirmacaoCanal,
  type TipoCanal,
} from './useCadastroIdentidade';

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
    const campo = String(detalhe.campo);
    return [ROTULOS_CAMPOS[campo] ?? campo];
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
    <form className="formulario" onSubmit={handleEnviar}>
      <label>
        CNPJ da empresa
        <input
          value={cnpj}
          onChange={(e) => setCnpj(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          required
        />
      </label>
      <label>
        Seu nome
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          autoComplete="name"
          maxLength={200}
          required
        />
      </label>
      <label>
        Seu CPF
        <input
          value={cpf}
          onChange={(e) => setCpf(e.target.value)}
          inputMode="numeric"
          autoComplete="off"
          required
        />
      </label>
      <label>
        Seu e-mail
        <input
          type="email"
          value={email}
          onChange={(e) => handleEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <fieldset>
        <legend>Confirmar por</legend>
        <label>
          <input
            type="radio"
            name="canal_tipo"
            checked={canalTipo === 'email'}
            onChange={() => handleCanal('email')}
          />
          E-mail
        </label>
        <label>
          <input
            type="radio"
            name="canal_tipo"
            checked={canalTipo === 'telefone'}
            onChange={() => handleCanal('telefone')}
          />
          Celular
        </label>
      </fieldset>
      <label>
        {canalTipo === 'email' ? 'E-mail para confirmação' : 'Celular para confirmação'}
        <input
          type={canalTipo === 'email' ? 'email' : 'tel'}
          value={destino}
          onChange={(e) => setDestino(e.target.value)}
          autoComplete={canalTipo === 'email' ? 'email' : 'tel'}
          required
        />
      </label>
      <p>Esse canal fica registrado e será o único usado para confirmar trocas de conta.</p>
      {criar.error && <MensagemErro erro={criar.error} />}
      {campos.length > 0 && <p className="mensagem-erro">Confira: {campos.join(', ')}.</p>}
      <button type="submit" disabled={criar.isPending}>
        {criar.isPending ? 'Enviando…' : 'Criar a identidade'}
      </button>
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
    <form className="formulario" onSubmit={handleConfirmar}>
      <p>
        Enviamos um código para <strong>{cadastro.canal_destino}</strong>.
      </p>
      <label>
        Código de 6 dígitos
        <input
          value={codigo}
          onChange={(e) => setCodigo(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          required
        />
      </label>
      {confirmar.data && !confirmar.data.confirmado && (
        <p role="alert" className="mensagem-erro">
          {mensagemDoMotivo(confirmar.data)}
        </p>
      )}
      {confirmar.error && <MensagemErro erro={confirmar.error} />}
      {reenviar.error && <MensagemErro erro={reenviar.error} />}
      {reenviar.isSuccess && <p role="status">Enviamos um código novo.</p>}
      <div className="acoes">
        <button type="submit" disabled={confirmar.isPending}>
          Confirmar
        </button>
        <button type="button" onClick={handleReenviar} disabled={reenviar.isPending}>
          Reenviar código
        </button>
        <Link to="/caixa-de-saida" target="_blank">
          Abrir a caixa de saída
        </Link>
      </div>
    </form>
  );
}

export function CadastroIdentidade() {
  // 1. Hooks
  const { data: cadastro, isPending, error } = useCadastroEmAndamento();

  // 4. Render
  if (isPending) return <p>Carregando…</p>;
  if (error) return <MensagemErro erro={error} />;

  return (
    <>
      <h1>Criar a identidade da empresa</h1>
      {cadastro === null ? (
        <FormularioCadastro />
      ) : cadastro.canal_confirmado ? (
        <>
          <p>
            <strong>{cadastro.razao_social}</strong>
          </p>
          <p role="status">
            Canal confirmado. Ele será o único usado para confirmar trocas de conta.
          </p>
        </>
      ) : (
        <>
          <p>
            <strong>{cadastro.razao_social}</strong>
          </p>
          <EtapaCodigo cadastro={cadastro} />
        </>
      )}
    </>
  );
}
