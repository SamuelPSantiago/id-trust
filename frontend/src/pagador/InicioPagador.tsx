import { Link } from 'react-router';
import { IconeBanco, IconeSetaDireita } from '../compartilhado/icones/icones';
import { Button } from '../compartilhado/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../compartilhado/ui/card';
import { useSessaoPagador } from './useAcessoPagador';

export function InicioPagador() {
  // 1. Hooks
  const { data: sessao, isPending } = useSessaoPagador();

  // 4. Render
  if (isPending) return <p className="text-muted-foreground">Carregando…</p>;

  if (sessao) {
    return (
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Painel do pagador</h1>
        <p className="text-muted-foreground">
          {sessao.nome} · CNPJ {sessao.cnpj}. Aqui você busca, vincula e acompanha os seus
          fornecedores.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Painel do pagador</h1>
        <p className="text-muted-foreground">
          Aqui você busca, vincula e acompanha os seus fornecedores.
        </p>
      </div>
      <Card className="max-w-lg">
        <CardHeader>
          <div className="bg-brand/10 text-primary mb-2 flex size-10 items-center justify-center rounded-xl">
            <IconeBanco className="size-5" />
          </div>
          <CardTitle>Acesso do pagador</CardTitle>
          <CardDescription>
            Cadastre a sua empresa para buscar fornecedores com identidade verificada.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild>
            <Link to="/pagador/cadastro">
              Cadastrar o pagador
              <IconeSetaDireita />
            </Link>
          </Button>
        </CardFooter>
      </Card>
      <p className="text-muted-foreground text-sm">
        Já tem acesso?{' '}
        <Link to="/pagador/entrar" className="text-foreground font-medium underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
