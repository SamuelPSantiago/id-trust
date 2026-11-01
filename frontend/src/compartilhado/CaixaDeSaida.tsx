import { IconeCaixaEntrada, IconeEmail } from './icones/icones';
import { Cabecalho } from './Cabecalho';
import { MensagemErro } from './MensagemErro';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useCaixaDeSaida } from './useCaixaDeSaida';

export function CaixaDeSaida() {
  const { data, isPending, error } = useCaixaDeSaida();

  return (
    <>
      <Cabecalho secao="Caixa de saída" />
      <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Caixa de saída (simulada)</h1>
          <p className="text-muted-foreground">
            Aqui aparecem as mensagens que, fora da demo, iriam por e-mail ou SMS.
          </p>
        </div>
        {isPending ? (
          <p className="text-muted-foreground">Carregando…</p>
        ) : error ? (
          <MensagemErro erro={error} />
        ) : data.itens.length === 0 ? (
          <Card className="items-center py-12 text-center">
            <IconeCaixaEntrada className="icone-mono size-10" />
            <p className="text-muted-foreground">Nenhuma mensagem ainda.</p>
          </Card>
        ) : (
          <ul className="space-y-3">
            {data.itens.map((mensagem) => (
              <li key={mensagem.id}>
                <Card className="gap-3 py-5">
                  <CardHeader className="grid-cols-[auto_1fr_auto] items-center gap-x-3">
                    <div className="bg-muted row-span-2 flex size-9 items-center justify-center rounded-full">
                      <IconeEmail className="size-4" />
                    </div>
                    <CardTitle>{mensagem.assunto}</CardTitle>
                    <span className="text-muted-foreground row-span-2 text-xs">
                      {new Date(mensagem.criada_em).toLocaleString('pt-BR')}
                    </span>
                    <CardDescription>Para: {mensagem.destino}</CardDescription>
                  </CardHeader>
                  <CardContent className="text-sm">{mensagem.corpo}</CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
