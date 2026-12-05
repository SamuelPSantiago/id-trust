// Redes sociais aceitas em perfis oficiais; espelha PlataformaPerfil no backend.
export const PLATAFORMAS = [
  { valor: 'instagram', rotulo: 'Instagram' },
  { valor: 'x', rotulo: 'X' },
  { valor: 'linkedin', rotulo: 'LinkedIn' },
  { valor: 'tiktok', rotulo: 'TikTok' },
  { valor: 'facebook', rotulo: 'Facebook' },
  { valor: 'youtube', rotulo: 'YouTube' },
];

export const nomePlataforma = (valor: string) =>
  PLATAFORMAS.find((p) => p.valor === valor)?.rotulo ?? valor;
