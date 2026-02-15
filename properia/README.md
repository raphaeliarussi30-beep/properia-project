This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Banco de dados e migrations (Prisma)

Este projeto usa Prisma com migrations em SQL (pasta `prisma/migrations`). O fluxo
para alterar tabelas/colunas e sincronizar o client e o banco e o seguinte:

1) Edite o schema (`prisma/schema.prisma`) com o novo modelo.
2) Crie uma nova migration SQL em `prisma/migrations/<timestamp>_descricao/migration.sql`
   com os `CREATE TABLE`/`ALTER TABLE` necessarios.
3) Aplique no banco:
   - `npx prisma migrate deploy`
4) Gere o client do Prisma:
   - `npx prisma generate`

Observacao: aqui usamos migrations manuais em SQL, entao nao usamos `prisma migrate dev`.
Se precisar resetar o banco local, use `prisma migrate reset` (isso apaga dados).

### Exemplos no projeto

- `prisma/migrations/20260117120000_add_visits/migration.sql`
  - Cria a tabela `Visit` e indices.
- `prisma/migrations/20260117130000_add_chat/migration.sql`
  - Cria `Conversation` e `Message` para o chat.
- `prisma/migrations/20260117141000_add_conversation_reads/migration.sql`
  - Adiciona colunas de leitura em `Conversation`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
