import { Link } from 'react-router';
import { Cabecalho } from './Cabecalho';
import { Button } from './ui/button';

export function PaginaNaoEncontrada() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto flex max-w-5xl flex-col items-start gap-4 px-4 py-16">
        <h1 className="text-3xl font-normal tracking-[-0.028em]">Página não encontrada</h1>
        <Button asChild variant="outline">
          <Link to="/">Voltar ao início</Link>
        </Button>
      </main>
    </>
  );
}
