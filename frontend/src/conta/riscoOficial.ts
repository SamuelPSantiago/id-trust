// Níveis de risco do decodificador, usados no Validar e no Laboratório.
export type Risco = 'baixo' | 'atencao' | 'perigo';

export const RISCO: Record<Risco, { rotulo: string; classe: string; lina: string }> = {
  baixo: {
    rotulo: 'Risco baixo',
    classe: 'bg-sucesso/10 text-sucesso',
    lina: 'Tudo certo com o que você vai assinar. Mesmo assim, só confirme se foi você quem pediu.',
  },
  atencao: {
    rotulo: 'Atenção',
    classe: 'bg-aviso/10 text-aviso',
    lina: 'Calma: leia os pontos abaixo antes de confirmar. Na dúvida, não assine e fale com a gente.',
  },
  perigo: {
    rotulo: 'Perigo',
    classe: 'bg-destructive/10 text-destructive',
    lina: 'Eu não assinaria isso. Se alguém está apressando você, é sinal de golpe.',
  },
};
