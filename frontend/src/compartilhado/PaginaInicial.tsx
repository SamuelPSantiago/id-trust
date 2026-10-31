import { Link } from 'react-router';

export function PaginaInicial() {
  return (
    <main>
      <h1>Id Trust</h1>
      <ul>
        <li>
          <Link to="/fornecedor">Sou fornecedor</Link>
        </li>
        <li>
          <Link to="/pagador">Sou pagador</Link>
        </li>
      </ul>
    </main>
  );
}
