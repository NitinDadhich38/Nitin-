# PRAN

PRAN's website, membership application, private member area, and staff admin console are implemented as a Next.js 14 server application backed by Supabase. See [HOSTEASY-DEPLOY.md](HOSTEASY-DEPLOY.md) for the Node.js deployment bundle and required production setup. The static `membership-app/` directory is a historical prototype, not the current full member journey.

## Local development

Install dependencies with `npm ci`, configure `.env.local` from `.env.example`, then run `npm run dev`. Local membership preview can use `PRAN_MEMBERSHIP_BACKEND=local`; local preview suppresses transactional email.

For general Next.js commands and framework details, see [Next.js documentation](https://nextjs.org/docs).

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
