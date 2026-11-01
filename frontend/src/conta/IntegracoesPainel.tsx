import { Link } from 'react-router';
import { Button } from '../compartilhado/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '../compartilhado/ui/card';

// shortcut: só a vitrine; nenhuma integração existe no backend ainda. Ligar cada botão quando houver.
const INTEGRACOES = [
  {
    titulo: 'API',
    texto: 'Consulte e valide a identidade da empresa direto do seu sistema, com chave de acesso.',
  },
  {
    titulo: 'ERP',
    texto: 'Envie os dados verificados para o cadastro de fornecedores do seu ERP.',
  },
  {
    titulo: 'CRM',
    texto: 'Mantenha clientes e parceiros no CRM com o selo e os dados da identidade.',
  },
];

export function IntegracoesPainel() {
  return (
    <div className="grid gap-6">
      <h1 className="flex h-9 items-center text-base font-semibold tracking-tight">Integrações</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <span className="bg-primary/10 text-primary w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold">
              Disponível
            </span>
            <CardTitle className="text-lg">Planilha</CardTitle>
            <CardDescription>
              Sem integração: suba um CSV com os CNPJs e as contas e valide tudo na hora.
            </CardDescription>
          </CardHeader>
          <CardFooter className="mt-auto">
            <Button asChild>
              <Link to="/painel/validar">Validar planilha</Link>
            </Button>
          </CardFooter>
        </Card>
        {INTEGRACOES.map(({ titulo, texto }) => (
          <Card key={titulo}>
            <CardHeader>
              <span className="text-muted-foreground bg-muted w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold">
                Em breve
              </span>
              <CardTitle className="text-lg">{titulo}</CardTitle>
              <CardDescription>{texto}</CardDescription>
            </CardHeader>
            <CardFooter className="mt-auto">
              <Button variant="outline" disabled>
                Conectar
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
