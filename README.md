This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

## Prices

Each recommended part shows the lowest price found at Best Buy and Amazon. Prices come from `data/prices.json`, a snapshot written by a script, so the site never calls a paid API while someone is browsing.

To fill or refresh the snapshot:

1. Sign up at [searchapi.io](https://www.searchapi.io) (100 free requests, no card) and put your key in `.env.local` as `SEARCHAPI_API_KEY` (see `.env.example`).
2. Run `npm run prices`. It looks up every catalogue part at both stores, about 70 requests in total, and saves after each one.
3. Commit `data/prices.json` and deploy.

The free plan only allows 20% of its credits per hour, so the first run stops partway. Run `npm run prices` again an hour later and it picks up where it left off. `npm run prices -- --all` re-checks everything.

Title matching rules for each part live in `lib/hardware.ts`; parts with no snapshot entry show "Price comparison coming soon".

## Photo credits

The 52 part photos in `public/parts/` are from [Unsplash](https://unsplash.com) under the Unsplash License, by Aakash Malik, Albert Stoynov, Alexandre Debiève, Andrey Matveev, Andy Holmes, Anne Nygård, Bartosz Kwitkowski, Bermix Studio, Bhautik Patel, Brecht Corbeel, Brian Kostiuk, Devan Morgan, Đào Hiếu, He Junhui, Hudson McNamara, Igor Omilaev, James Tilden, Jonathan Borba, KC Shum, Kedibone Isaac Makhumisane, Liam Briese, Manuel, Michael Dziedzic, Nathan Anderson, Olivier Collet, Petr Urbanek, Rafael Pol, Roman Spiridonov, sdl sanjaya, Slejven Djurakovic, Tai Bui, Umberto and William Warby.
