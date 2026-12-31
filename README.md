# Insert Token

A community site for games made with AI: play, rate, review, search and submit. Next.js on Vercel, with Postgres for data and a private Vercel Blob store for game files.

## Run it on your computer

```
npm install
npm run dev
```

Data goes into `.data/`. Set `ADMIN_KEY` in `.env.local` to try the admin page.

## Settings on Vercel

| Name | What it does |
| --- | --- |
| `SESSION_SECRET` | Signs login cookies. Changing it signs everyone out. |
| `ADMIN_KEY` | Typed once at `/admin` to make your account an admin. |
| `SITE_URL` | Optional. Your own domain, used in the sitemap and link previews. |

A private Blob store must be connected to the project.

## Where things are

- `lib/site.ts`: site name, tagline, genres, AI tools, time zone
- `content/articles.ts`: the built-in guides and blog posts
- `games/` and `lib/house.ts`: starter games
- `DESIGN.md`: the layout and hierarchy rules
- `app/globals.css`: all styling, with colors at the top
- `lib/store.ts`: the only file that touches storage. It uses Postgres when `DATABASE_URL` is set. The first time, it copies the data over from Blob by itself.
- `app/mcp/` and `lib/oauth.ts`: publishing from AI apps, and the sign-in for it
- `lib/publish.ts`: publishing and updating games, shared by the website and MCP
- `app/g/`: serves uploaded games in a sandbox. Never add `allow-same-origin` there, because it would give games access to players' accounts.
