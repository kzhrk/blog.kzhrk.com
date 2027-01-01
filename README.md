# blog.kzhrk.com

Personal blog built with TanStack Start and deployed to Cloudflare Workers.

## Tech Stack

- **Framework**: TanStack Start (React 19, Vite)
- **Styling**: CSS Modules + PostCSS (autoprefixer)
- **Deployment**: Cloudflare Workers (static assets + Worker, via @cloudflare/vite-plugin)
- **Content**: Markdown files with YAML-style frontmatter (parsed by `src/lib/frontmatter.ts`)
- **Lint / Format**: oxlint, oxfmt
- **Type check**: TypeScript 7
- **Test**: Vitest 5

All pages are prerendered at build time and served as static assets. The Worker handles 404 pages and the data requests made during client-side navigation.

## Setup

```bash
pnpm install
```

## Development

Start the development server on `http://localhost:3000`:

```bash
pnpm dev
```

## Build

Build the application and prerender all pages into `dist/`:

```bash
pnpm build
```

## Preview

Preview the production build locally:

```bash
pnpm preview
```

## Lint, Format, Type check, Test

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
```

## Deploy

Deploy to Cloudflare Workers:

```bash
pnpm deploy
```

### Environment Variables

Set the following environment variables in `.env` or GitHub Secrets:

| Variable | Description |
|----------|-------------|
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with Workers permissions |

### Posting new articles to X

When a push to `main` adds a file under `posts/`, the `deploy` workflow posts its title and URL to X ([@kzhrk0430](https://x.com/kzhrk0430)) after the deploy succeeds.

X apps created on or after December 1, 2026 cannot use OAuth 1.0a, so the script uses OAuth 2.0 (Authorization Code Flow with PKCE). Access tokens expire after 2 hours and refresh tokens are single-use, so every run exchanges the refresh token and writes the new one back to GitHub Secrets.

Set the following GitHub Secrets:

| Secret | Description |
|--------|-------------|
| `X_CLIENT_ID` | OAuth 2.0 Client ID of the X developer app |
| `X_CLIENT_SECRET` | OAuth 2.0 Client Secret (confidential client only) |
| `X_REFRESH_TOKEN` | Refresh token issued for @kzhrk0430 (rotated automatically) |
| `SECRETS_WRITE_TOKEN` | Fine-grained personal access token for this repository with **Secrets: Read and write** permission, used to save the rotated refresh token |

Initial setup:

1. In the X developer console, enable OAuth 2.0 user authentication with **Read and write** permission and register `http://127.0.0.1:8787/callback` as a callback URL.
2. Run the authorization locally and approve the app as @kzhrk0430. `--save` stores the refresh token in GitHub Secrets with your local `gh`:

   ```bash
   X_CLIENT_ID=... X_CLIENT_SECRET=... pnpm x-authorize --save
   ```

The `refresh-x-token` workflow rotates the refresh token once a month so that it does not expire (about 6 months) while no article is published. If saving the rotated token ever fails, run `pnpm x-authorize --save` again.

To preview the post text without posting:

```bash
DRY_RUN=1 pnpm post-to-x posts/2026-12-31-review-2026.md
```

## Project Structure

```
├── posts/              # Markdown blog posts
├── src/
│   ├── routes/         # TanStack Router file routes (__root, index, posts/$, server routes)
│   ├── pages/          # Page components and their CSS Modules
│   ├── components/     # React components and their CSS Modules
│   ├── lib/            # Utility functions (posts, markdown, chatbot)
│   ├── styles/         # Design tokens, reset, shared CSS Modules
│   └── types/          # TypeScript type definitions
├── docs/               # Implementation plans
├── vite.config.ts      # Vite / TanStack Start configuration
└── cloudflare.config.ts # Cloudflare Workers configuration
```
