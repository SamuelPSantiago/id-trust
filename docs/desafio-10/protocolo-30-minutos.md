# Protocolo: verificar antes de agir e responder em 30 minutos

## Para o cliente verificado: como saber se é oficial

As verificações ficam no painel, para quem tem identidade ativa: quem checa também é checado.

1. **Toda comunicação nossa traz um código `IDT-XXXX-XXXX`.** Se a mensagem não tem
   código, ou se o código não aparece no Validar (aba Isto é oficial?), ela não é nossa.
2. **Cole no Validar, aba Isto é oficial?, o link, o código ou a carteira.** A resposta chega em menos de 10
   segundos, conferida contra:
   - o registro assinado pela carteira oficial (EIP-191), que qualquer pessoa pode
     conferir em `/api/oficial/registro`;
   - o contrato `RegistroOficial` na Sepolia, onde ficam só os hashes.
3. **Antes de assinar qualquer transação, cole-a em "Antes de assinar".** A Lina explica em
   português o que sai da sua carteira, para quem, e o risco: baixo, atenção ou perigo.
4. **Nunca pedimos:** senha, código recebido por e-mail ou SMS, frase de recuperação da
   carteira, nem pagamento para "liberar" saque. Também não usamos encurtador de link.

## Para a empresa: os primeiros 30 minutos de um golpe

| Minuto | Quem | O que fazer |
|---|---|---|
| 0–5 | Quem recebeu a denúncia (suporte) | Abrir o incidente: guardar print, link, carteira e horário. Colar tudo no Validar (aba Isto é oficial?) para confirmar que **não** é nosso. |
| 5–10 | Segurança | Se um canal **nosso** foi comprometido (domínio, carteira ou comunicado), chamar `revogar()` no contrato `RegistroOficial`. Todos os verificadores passam a responder "revogado" na hora, sem novo deploy. |
| 5–10 | Segurança | Ler os alertas `INCIDENTE limite excedido` no log da API para ver se o ataque também está batendo no sistema. |
| 10–15 | Comunicação | Publicar o aviso oficial com um código novo (ex.: `IDT-9B2N-4T7C`, "Aviso de golpe usando o nome da ID Trust"), registrado no contrato. A mensagem diz o que o golpe pede e o que fazer. |
| 15–20 | Suporte | Responder quem denunciou com o link do aviso. Quem já assinou uma aprovação recebe o passo a passo para revogá-la: em "Antes de assinar", aparece como "Cancela a autorização…", risco baixo. |
| 20–25 | Jurídico e segurança | Pedir a derrubada do domínio falso ao registrador e à hospedagem. Reportar a carteira do golpista ao explorador e às corretoras. |
| 25–30 | Segurança | Acrescentar o caso aos exemplos do Laboratório (`oficial/demonstracao.py`). Assim ele vira teste automatizado e não volta a passar. |

**Depois dos 30 minutos:** fazer um pós-incidente em até 48 h, com a linha do tempo, o que
falhou e as mudanças decididas.
