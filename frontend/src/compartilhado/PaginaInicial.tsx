import { Link } from 'react-router';
import { IconeBanco, IconeEmpresa, IconeSetaDireita } from './icones/icones';
import { Cabecalho } from './Cabecalho';
import { Logo } from './Logo';
import { Card, CardDescription, CardHeader, CardTitle } from './ui/card';

const PERFIS = [
  {
    caminho: '/fornecedor',
    titulo: 'Sou fornecedor',
    descricao: 'Crie e mantenha a identidade verificada da sua empresa.',
    Icone: IconeEmpresa,
  },
  {
    caminho: '/pagador',
    titulo: 'Sou pagador',
    descricao: 'Busque, vincule e acompanhe fornecedores verificados.',
    Icone: IconeBanco,
  },
];

export function PaginaInicial() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto max-w-5xl px-4 py-16">
        <div className="mb-10 space-y-2">
          <h1>
            <Logo className="text-4xl" />
          </h1>
          <p className="text-muted-foreground text-lg">
            Identidades verificadas de fornecedores para o contas a pagar.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {PERFIS.map(({ caminho, titulo, descricao, Icone }) => (
            <Link key={caminho} to={caminho} className="group ic-trigger">
              <Card className="group-hover:border-primary/30 h-full transition-[border-color,box-shadow] group-hover:shadow-md">
                <CardHeader>
                  <div className="bg-brand/10 text-primary mb-2 flex size-10 items-center justify-center rounded-xl">
                    <Icone className="size-5" />
                  </div>
                  <CardTitle className="flex items-center gap-2">
                    {titulo}
                    <IconeSetaDireita className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </CardTitle>
                  <CardDescription>{descricao}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
