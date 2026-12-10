# Avaliação de TCC – IFS  (HUB LABIC → /tcc)

Sistema web para as bancas de TCC lançarem notas online, com cálculo automático e geração da Ata (Apêndice 5), Folha de Aprovação, Declarações e Fichas individuais (IN 06/2024).

Endereço: **https://hub-labic.vercel.app/tcc**

## Como está montado
- Código: `apps/tcc/` (Vite + React). No `npm run build` do HUB, o script `prebuild` monta o app em `public/tcc/`, servido pelo Next (rewrite em `next.config.ts`).
- Banco: projeto Supabase **avaliacao-tcc-ifs** (`hcedifmptpznhgjrzwha`), separado do banco do acervo. Esquema e regras de acesso em `supabase/schema.sql`.
- Variável na Vercel (projeto hub-labic): `TCC_SUPABASE_ANON_KEY` = anon key do projeto avaliacao-tcc-ifs. A URL já está no código.

## Como funciona
1. A coordenação cadastra a defesa e a banca (orientador, coorientador opcional, avaliadores) com o e-mail de cada um.
2. **Copiar convite** gera a mensagem para mandar por e-mail/WhatsApp.
3. Cada membro entra com o e-mail, recebe um link de acesso (sem senha), preenche a ficha, salva rascunho e confirma. Ninguém vê as notas dos colegas.
4. Com todos confirmados: nota final (média simples das médias dos membros) e Aprovado/Reprovado pela nota mínima.
5. A coordenação encerra a defesa (trava as notas) e imprime/salva em PDF os documentos.

Média de cada membro = Monografia (0–10) × 0,8 + Apresentação Oral (0–10) × 0,2. Orientador usa o Apêndice 2; os demais, o Apêndice 3.

## Configuração do login (Supabase → Authentication)
- **URL Configuration**: Site URL `https://hub-labic.vercel.app/tcc`; Redirect URLs `https://hub-labic.vercel.app/tcc/**`.
- **SMTP Settings**: configure um SMTP próprio (Resend, Brevo ou Gmail com senha de app). O envio padrão do Supabase só manda poucos e-mails por hora.
- Novo admin: `insert into admins (email) values ('email@ifs.edu.br');` no SQL Editor.

## Desenvolvimento
```bash
cd apps/tcc
cp .env.example .env    # cole a anon key
npm install
npm run dev             # http://localhost:5173/tcc/
npm test                # confere o cálculo com a planilha de exemplo (nota 4,5)
```

## Onde mexer
- Critérios e pesos: `src/lib/criterios.js` · Cálculo: `src/lib/calculo.js`
- Documentos: `src/pages/Documento.jsx` — a Ata segue o Apêndice 5 oficial; Folha de Aprovação e Declaração ainda são provisórias
- Cabeçalho oficial (brasão): `public/cabecalho-ifs.jpg`
