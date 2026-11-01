import { Link } from 'react-router';
import { MensagemErro } from './MensagemErro';
import { useCaixaDeSaida } from './useCaixaDeSaida';

export function CaixaDeSaida() {
  const { data, isPending, error } = useCaixaDeSaida();

  return (
    <>
      <header className="cabecalho">
        <Link to="/">Id Trust</Link>
        <span>·</span>
        <span>Caixa de saída</span>
      </header>
      <main>
        <h1>Caixa de saída (simulada)</h1>
        <p>Aqui aparecem as mensagens que, fora da demo, iriam por e-mail ou SMS.</p>
        {isPending ? (
          <p>Carregando…</p>
        ) : error ? (
          <MensagemErro erro={error} />
        ) : data.itens.length === 0 ? (
          <p>Nenhuma mensagem ainda.</p>
        ) : (
          <ul className="lista-mensagens">
            {data.itens.map((mensagem) => (
              <li key={mensagem.id} className="mensagem">
                <p>
                  <strong>Para:</strong> {mensagem.destino}
                </p>
                <p>
                  <strong>Assunto:</strong> {mensagem.assunto}
                </p>
                <p>{mensagem.corpo}</p>
                <p className="mensagem-data">
                  {new Date(mensagem.criada_em).toLocaleString('pt-BR')}
                </p>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
