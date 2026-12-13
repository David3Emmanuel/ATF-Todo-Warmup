# Tick

A to-do list web app with user accounts, built for the ATF Challenge warm-up exercise.

- **Live URL:** https://atf-todo.davidemmanuel.dev (backup: https://atf-todo-warmup.vercel.app)
- **Test account:** sent to the judges with the submission

## What was built

- Sign up, log in and log out with an email and password. Sessions last 30 days and survive refreshes.
- Create, rename and delete lists, with a confirmation before a list is deleted.
- Add, edit, tick, untick and delete items. Done items are struck through and move to their own section.
- Each list shows how many items are open.
- Works on phones and desktops, in light and dark mode.

## Stack and hosting

| Part     | Choice                                                              |
| -------- | ------------------------------------------------------------------- |
| App      | Next.js and TypeScript. The pages and the API are one project.      |
| Database | Postgres through `pg`. Local runs use PGlite, an embedded Postgres. |
| Hosting  | Vercel, with a Neon Postgres database. Both run in London.          |

## Run it locally

You need Node.js 22 or newer and [pnpm](https://pnpm.io/installation).

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. There is no database to install: data is kept in `.data/`, and the tables are created on first use.

To use your own Postgres server instead, copy `.env.example` to `.env.local` and set `DATABASE_URL`.

### Tests

```sh
pnpm build
pnpm test
```

The tests start the production build with an in-memory database and call it over HTTP. They include one user trying to read and change another user's data. GitHub Actions runs them on every push to `main`.

## Deploy it

1. Import the repository into Vercel.
2. Add a Neon Postgres database from the project's Storage tab, which sets `DATABASE_URL`.
3. Redeploy. The tables are created on the first request.

## How data is protected

- Passwords are hashed with scrypt and a random salt for each user.
- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`. The database stores only a hash of its token, and logging out deletes it.
- Every list and item query checks the owner in the SQL itself. Another user's list gives the same "not found" as one that doesn't exist.
- Writes from other sites are rejected, and repeated login attempts are throttled.

## Known issues

- Some networks fail to reach `*.vercel.app` addresses, so the backup URL may time out. Use the main live URL.
- There is no password reset, and email addresses are not verified.
- Changes made on another device appear after a refresh, not live.
