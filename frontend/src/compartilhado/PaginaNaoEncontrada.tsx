import { Link } from 'react-router';

export function PaginaNaoEncontrada() {
  return (
    <main>
      <h1>Página não encontrada</h1>
      <Link to="/">Voltar ao início</Link>
    </main>
  );
}
