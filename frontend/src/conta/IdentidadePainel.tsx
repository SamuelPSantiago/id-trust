import { MensagemErro } from '../compartilhado/MensagemErro';
import { LinaDica } from '../compartilhado/Lina';
import { TituloPagina } from '../compartilhado/TituloPagina';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../compartilhado/ui/card';
import { CartaoIdentidade } from './CartaoIdentidade';
import { useSessaoRepresentante } from './useAcesso';
import { useCadastroEmAndamento } from './useCadastroIdentidade';
import { useVerificacoes } from './useVerificacaoIdentidade';
import { ListaCamadas } from './VerificacaoIdentidade';

const ROTULOS_FATOR = { passkey: 'Passkey', totp: 'App autenticador' } as const;

export function IdentidadePainel() {
  // 1. Hooks
  // O LayoutPainel só renderiza a página com sessão e cadastro ativo já carregados.
  const cadastro = useCadastroEmAndamento().data!;
  const sessao = useSessaoRepresentante().data!;
  const verificacoes = useVerificacoes(cadastro.id);

  // 4. Render
  return (
    <div className="grid gap-12">
      <TituloPagina numero="02" titulo="Identidade" />
      <LinaDica>
        Aqui fica o que foi conferido na empresa. Mostre este selo a quem precisa confiar em você.
      </LinaDica>
      <CartaoIdentidade cadastro={cadastro} ativadaEm={verificacoes.data?.ativada_em} />
      <div className="grid gap-12 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Verificações</CardTitle>
            <CardDescription>
              Cada camada foi checada na fonte oficial antes de a identidade ficar ativa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {verificacoes.error ? (
              <MensagemErro erro={verificacoes.error} />
            ) : verificacoes.data ? (
              <ListaCamadas camadas={verificacoes.data.camadas} />
            ) : (
              <p className="text-muted-foreground text-sm">Carregando…</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Acesso</CardTitle>
            <CardDescription>Como a empresa confirma ações e entra no portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 text-sm">
              <div className="grid gap-0.5">
                <dt className="text-muted-foreground text-xs">Canal de confirmação</dt>
                <dd className="font-medium">{cadastro.canal_destino}</dd>
              </div>
              <div className="grid gap-0.5">
                <dt className="text-muted-foreground text-xs">Fator de acesso</dt>
                <dd className="font-medium">{ROTULOS_FATOR[sessao.fator]}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
