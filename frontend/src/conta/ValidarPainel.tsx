import { useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { TituloPagina } from '../compartilhado/TituloPagina';
import { useMutation } from '@tanstack/react-query';
import { api } from '../compartilhado/api';
import { IconeBanco, IconeChave } from '../compartilhado/icones/icones';
import { MensagemErro } from '../compartilhado/MensagemErro';
import { somenteDigitos } from '../compartilhado/somenteDigitos';
import { Button } from '../compartilhado/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../compartilhado/ui/card';
import { Input } from '../compartilhado/ui/input';
import { Label } from '../compartilhado/ui/label';
import { RadioGroup, RadioGroupItem } from '../compartilhado/ui/radio-group';
import { cn } from '../compartilhado/ui/utils';
import {
  VerificacaoAssinatura,
  VerificacaoOficial,
  type TipoVerificacao,
} from './VerificacaoOficial';

type Aba = 'boleto' | 'conta' | TipoVerificacao | 'assinar';
type Resultado =
  'confere' | 'atencao' | 'diverge' | 'nao_comparavel' | 'nao_verificado' | 'invalido';

interface Fornecedor {
  cnpj: string;
  razao_social: string;
  verificado: boolean;
}

interface Validacao {
  resultado: Resultado;
  fornecedor: Fornecedor | null;
  motivos: string[];
  boleto?: {
    banco: string;
    valor: string | null;
    vencimento: string | null;
    vencido: boolean;
  } | null;
}

const ABAS: { valor: Aba; rotulo: string }[] = [
  {
    valor: 'boleto',
    rotulo: 'Boleto',
  },
  {
    valor: 'conta',
    rotulo: 'Dados bancários',
  },
  { valor: 'link', rotulo: 'Link' },
  { valor: 'perfil', rotulo: 'Perfil @' },
  { valor: 'carteira', rotulo: 'Carteira' },
  { valor: 'comunicado', rotulo: 'Comunicado' },
  {
    valor: 'assinar',
    rotulo: 'Antes de assinar',
  },
];

const RESULTADO: Record<Resultado, { rotulo: string; classe: string }> = {
  confere: { rotulo: 'Confere', classe: 'bg-sucesso/10 text-sucesso' },
  atencao: { rotulo: 'Atenção', classe: 'bg-aviso/10 text-aviso' },
  diverge: { rotulo: 'Não confere', classe: 'bg-destructive/10 text-destructive' },
  nao_comparavel: { rotulo: 'Não dá para comparar', classe: 'bg-muted text-muted-foreground' },
  nao_verificado: { rotulo: 'Fornecedor não verificado', classe: 'bg-aviso/10 text-aviso' },
  invalido: { rotulo: 'Boleto inválido', classe: 'bg-destructive/10 text-destructive' },
};

function formatarData(iso: string): string {
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function Campo({ id, rotulo, children }: { id: string; rotulo: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}

function CampoCnpj({
  id,
  rotulo,
  valor,
  onChange,
  obrigatorio = true,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  obrigatorio?: boolean;
}) {
  return (
    <Campo id={id} rotulo={rotulo}>
      <Input
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder="00.000.000/0000-00"
        inputMode="numeric"
        maxLength={18}
        autoComplete="off"
        required={obrigatorio}
      />
    </Campo>
  );
}

function ResultadoValidacao({ validacao }: { validacao: Validacao }) {
  const { resultado, fornecedor, motivos, boleto } = validacao;
  return (
    <Card>
      <CardHeader>
        <span
          className={cn(
            'w-fit rounded-full px-2.5 py-0.5 text-xs font-medium',
            RESULTADO[resultado].classe,
          )}
        >
          {RESULTADO[resultado].rotulo}
        </span>
        <CardTitle className="text-lg">
          {fornecedor?.razao_social ?? 'CNPJ sem identidade'}
        </CardTitle>
        {fornecedor && (
          <CardDescription>
            {fornecedor.verificado
              ? 'Identidade verificada no Id Trust'
              : 'Identidade não verificada'}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        {boleto && (
          <dl className="grid grid-cols-3 gap-3">
            <div>
              <dt className="text-muted-foreground text-xs">Banco emissor</dt>
              <dd className="font-medium">{boleto.banco}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Valor</dt>
              <dd className="font-medium">
                {boleto.valor
                  ? Number(boleto.valor).toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground text-xs">Vencimento</dt>
              <dd className={cn('font-medium', boleto.vencido && 'text-destructive')}>
                {boleto.vencimento ? formatarData(boleto.vencimento) : '—'}
                {boleto.vencido && ' (vencido)'}
              </dd>
            </div>
          </dl>
        )}
        {motivos.length > 0 && (
          <ul className="text-muted-foreground list-disc space-y-1 pl-5">
            {motivos.map((motivo) => (
              <li key={motivo}>{motivo}</li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function ValidacaoBoleto() {
  // 1. Hooks
  const [cnpj, setCnpj] = useState('');
  const [linha, setLinha] = useState('');
  const [beneficiario, setBeneficiario] = useState('');
  const validar = useMutation({
    mutationFn: (corpo: object) => api.post<Validacao>('/identidades/validacao-boleto', corpo),
  });

  // 2. Handlers
  function handleEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    validar.mutate({
      cnpj_fornecedor: cnpj,
      linha_digitavel: somenteDigitos(linha),
      cnpj_beneficiario: beneficiario.trim() || null,
    });
  }

  // 4. Render
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Confira um boleto antes de pagar</CardTitle>
          <CardDescription>
            Digite a linha digitável e o CNPJ de quem cobra. Conferimos se o beneficiário é o
            fornecedor e se o banco emissor bate com a conta verificada dele.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleEnviar} className="flex flex-col gap-6">
          <CardContent className="grid gap-5">
            <CampoCnpj
              id="boleto-cnpj"
              rotulo="CNPJ do fornecedor"
              valor={cnpj}
              onChange={setCnpj}
            />
            <Campo id="boleto-linha" rotulo="Linha digitável ou código de barras">
              <Input
                id="boleto-linha"
                value={linha}
                onChange={(e) => setLinha(e.target.value)}
                placeholder="34191.09008 00000.000000 00000.000000 1 00000000000000"
                inputMode="numeric"
                maxLength={80}
                autoComplete="off"
                required
              />
            </Campo>
            <CampoCnpj
              id="boleto-beneficiario"
              rotulo="CNPJ do beneficiário impresso no boleto (opcional)"
              valor={beneficiario}
              onChange={setBeneficiario}
              obrigatorio={false}
            />
            {validar.error && <MensagemErro erro={validar.error} />}
          </CardContent>
          <CardFooter className="border-t">
            <Button type="submit" disabled={validar.isPending}>
              {validar.isPending ? 'Validando…' : 'Validar boleto'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      {validar.data && <ResultadoValidacao validacao={validar.data} />}
    </>
  );
}

function ValidacaoConta() {
  // 1. Hooks
  const [cnpj, setCnpj] = useState('');
  const [tipo, setTipo] = useState<'chave_pix' | 'conta'>('chave_pix');
  const [chave, setChave] = useState('');
  const [banco, setBanco] = useState('');
  const [agencia, setAgencia] = useState('');
  const [numero, setNumero] = useState('');
  const validar = useMutation({
    mutationFn: (corpo: object) => api.post<Validacao>('/identidades/validacao-conta', corpo),
  });

  // 2. Handlers
  function handleEnviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    validar.mutate({
      cnpj_fornecedor: cnpj,
      conta:
        tipo === 'chave_pix'
          ? { tipo, chave: chave.trim() }
          : {
              tipo,
              banco: somenteDigitos(banco),
              agencia: somenteDigitos(agencia),
              numero: numero.replace(/[^0-9Xx-]/g, ''),
            },
    });
  }

  // 4. Render
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Confira os dados bancários do fornecedor</CardTitle>
          <CardDescription>
            Recebeu uma conta ou chave Pix por e-mail ou na nota? Veja se bate com a conta
            verificada da identidade. A conta verificada nunca é mostrada.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleEnviar} className="flex flex-col gap-6">
          <CardContent className="grid gap-5">
            <CampoCnpj
              id="conta-cnpj"
              rotulo="CNPJ do fornecedor"
              valor={cnpj}
              onChange={setCnpj}
            />
            <RadioGroup
              value={tipo}
              onValueChange={(valor) => setTipo(valor as typeof tipo)}
              className="grid-cols-2"
            >
              <Label
                htmlFor="validar-chave-pix"
                className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
              >
                <RadioGroupItem id="validar-chave-pix" value="chave_pix" />
                <IconeChave className="size-4" />
                Chave Pix
              </Label>
              <Label
                htmlFor="validar-conta"
                className="has-[[data-state=checked]]:border-primary rounded-md border p-3 font-normal"
              >
                <RadioGroupItem id="validar-conta" value="conta" />
                <IconeBanco className="size-4" />
                Conta bancária
              </Label>
            </RadioGroup>
            {tipo === 'chave_pix' ? (
              <Campo id="validar-chave" rotulo="Chave Pix">
                <Input
                  id="validar-chave"
                  value={chave}
                  onChange={(e) => setChave(e.target.value)}
                  autoComplete="off"
                  maxLength={77}
                  required
                />
              </Campo>
            ) : (
              <div className="grid gap-5 sm:grid-cols-3">
                <Campo id="validar-banco" rotulo="Banco (3 dígitos)">
                  <Input
                    id="validar-banco"
                    value={banco}
                    onChange={(e) => setBanco(e.target.value)}
                    placeholder="001"
                    inputMode="numeric"
                    pattern="[0-9]{3}"
                    maxLength={3}
                    autoComplete="off"
                    required
                  />
                </Campo>
                <Campo id="validar-agencia" rotulo="Agência">
                  <Input
                    id="validar-agencia"
                    value={agencia}
                    onChange={(e) => setAgencia(e.target.value)}
                    inputMode="numeric"
                    pattern="[0-9]{1,5}"
                    maxLength={5}
                    autoComplete="off"
                    required
                  />
                </Campo>
                <Campo id="validar-numero" rotulo="Conta com dígito">
                  <Input
                    id="validar-numero"
                    value={numero}
                    onChange={(e) => setNumero(e.target.value)}
                    placeholder="56789-0"
                    maxLength={14}
                    autoComplete="off"
                    required
                  />
                </Campo>
              </div>
            )}
            {validar.error && <MensagemErro erro={validar.error} />}
          </CardContent>
          <CardFooter className="border-t">
            <Button type="submit" disabled={validar.isPending}>
              {validar.isPending ? 'Validando…' : 'Validar dados bancários'}
            </Button>
          </CardFooter>
        </form>
      </Card>
      {validar.data && <ResultadoValidacao validacao={validar.data} />}
    </>
  );
}

// Validação manual, sem integração e sem histórico: as mesmas regras da API, direto no painel.
export function ValidarPainel() {
  // 1. Hooks
  // ?aba=link abre direto na aba pedida (atalhos do Início).
  const [parametros] = useSearchParams();
  const [aba, setAba] = useState<Aba>(
    () => ABAS.find((a) => a.valor === parametros.get('aba'))?.valor ?? 'boleto',
  );

  // 4. Render
  return (
    <div className="grid grid-cols-1 gap-12">
      <TituloPagina titulo="Validar" />
      <div>
        <div role="tablist" className="flex max-w-full gap-8 overflow-x-auto">
          {ABAS.map(({ valor, rotulo }) => (
            <button
              key={valor}
              type="button"
              role="tab"
              aria-selected={aba === valor}
              onClick={() => setAba(valor)}
              className={cn(
                'glina-rotulo -mb-px border-b py-4 whitespace-nowrap transition-colors',
                aba === valor
                  ? 'border-foreground text-foreground'
                  : 'text-muted-foreground hover:text-foreground border-transparent',
              )}
            >
              {rotulo}
            </button>
          ))}
        </div>
        {aba === 'boleto' && <ValidacaoBoleto />}
        {aba === 'conta' && <ValidacaoConta />}
        {(aba === 'link' || aba === 'perfil' || aba === 'carteira' || aba === 'comunicado') && (
          <VerificacaoOficial key={aba} tipo={aba} />
        )}
        {aba === 'assinar' && <VerificacaoAssinatura />}
      </div>
    </div>
  );
}
