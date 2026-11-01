import { Link } from 'react-router';
import { IconeEmpresa, IconeSetaDireita } from '../compartilhado/icones/icones';
import { Button } from '../compartilhado/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../compartilhado/ui/card';

export function InicioFornecedor() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">Portal do fornecedor</h1>
        <p className="text-muted-foreground">
          Aqui você cria e mantém a identidade verificada da sua empresa.
        </p>
      </div>
      <Card className="max-w-lg">
        <CardHeader>
          <div className="bg-brand/10 text-primary mb-2 flex size-10 items-center justify-center rounded-xl">
            <IconeEmpresa className="size-5" />
          </div>
          <CardTitle>Identidade da empresa</CardTitle>
          <CardDescription>
            Uma identidade por CNPJ, verificada uma vez e aceita por qualquer pagador da rede.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild>
            <Link to="/fornecedor/cadastro">
              Criar a identidade da empresa
              <IconeSetaDireita />
            </Link>
          </Button>
        </CardFooter>
      </Card>
      <p className="text-muted-foreground text-sm">
        Já tem identidade?{' '}
        <Link to="/fornecedor/entrar" className="text-foreground font-medium underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
