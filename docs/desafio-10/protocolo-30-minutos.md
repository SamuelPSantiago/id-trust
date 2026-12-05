# Protocolo: verificar antes de agir e responder em 30 minutos

## Para a empresa verificada: deixar os canais prontos antes do golpe

1. **Cadastre todos os canais oficiais** na página **Canais oficiais** do painel: sites,
   perfis @, carteiras e comunicados. Cada mudança pede reautenticação, então uma sessão
   roubada não cadastra um canal falso.
2. **Ponha um código em cada comunicado.** Ao cadastrar um comunicado, o sistema gera um
   código `IDT-XXXX-XXXX`. Ele vai no texto do e-mail, SMS ou post, e quem recebe confere
   no Validar.
3. **Mantenha a lista em dia.** Perfil desativado ou carteira trocada: edite ou remova na
   hora. O canal antigo é revogado na blockchain e deixa de aparecer como oficial.

## Para o cliente verificado: como saber se é oficial

As verificações ficam no painel, para quem tem identidade ativa: quem checa também é checado.

1. **Cole no Validar o que recebeu, na aba certa:** Link, Perfil @, Carteira ou Comunicado.
   A resposta chega em menos de 10 segundos, com o nome e o CNPJ da empresa dona, conferida
   contra:
   - o registro assinado pela carteira oficial (EIP-191), que qualquer pessoa pode
     conferir em `/api/oficial/registro`;
   - o contrato `RegistroOficial` na Sepolia, onde ficam só os hashes.
2. **Mensagem sem código, ou com código que não aparece no Validar, não é oficial.**
3. **Antes de assinar qualquer transação, cole-a em "Antes de assinar".** A Lina explica em
   português o que sai da sua carteira, para quem, e o risco: baixo, atenção ou perigo.
4. **Empresa séria não pede:** senha, código recebido por e-mail ou SMS, frase de
   recuperação da carteira, nem pagamento para "liberar" saque. Também não usa encurtador
   de link.

## Para a empresa: os primeiros 30 minutos de um golpe

| Minuto | Quem | O que fazer |
|---|---|---|
| 0–5 | Quem recebeu a denúncia (suporte) | Abrir o incidente: guardar print, link, perfil, carteira e horário. Colar tudo no Validar, na aba de cada tipo, para confirmar que **não** é da empresa. |
| 5–10 | Segurança | Se um canal **da empresa** foi comprometido (site, perfil, carteira ou comunicado), removê-lo em **Canais oficiais**. O backend chama `revogar()` no contrato `RegistroOficial`, e todos os verificadores passam a responder "não reconhecido" na hora, sem novo deploy. |
| 5–10 | Segurança | Ler os alertas `INCIDENTE limite excedido` no log da API para ver se o ataque também está batendo no sistema. |
| 10–15 | Comunicação | Cadastrar um comunicado novo em **Canais oficiais** (ex.: "Aviso de golpe usando o nome da empresa") e publicar o aviso com o código gerado. A mensagem diz o que o golpe pede e o que fazer. |
| 15–20 | Suporte | Responder quem denunciou com o link do aviso. Quem já assinou uma aprovação recebe o passo a passo para revogá-la: em "Antes de assinar", aparece como "Cancela a autorização…", risco baixo. |
| 20–25 | Jurídico e segurança | Pedir a derrubada do domínio ou do perfil falso ao registrador, à hospedagem ou à rede social. Reportar a carteira do golpista ao explorador e às corretoras. |
| 25–30 | Segurança | Acrescentar o caso aos exemplos do Laboratório (`oficial/demonstracao.py`). Assim ele vira teste automatizado e não volta a passar. |

**Depois dos 30 minutos:** fazer um pós-incidente em até 48 h, com a linha do tempo, o que
falhou e as mudanças decididas.
