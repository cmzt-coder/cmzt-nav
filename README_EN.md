# CMZT Navigation

CMZT is an Angular directory based on [liuzi6612/nav](https://github.com/liuzi6612/nav), modified on December 24, 2026. It is distributed under [GPL-3.0](LICENSE).

Install with `pnpm install --frozen-lockfile` using Node.js 22 and pnpm 10. Run `npm run build:local` and `npm run local` to serve `http://127.0.0.1:7003/#/` for visitors and `http://127.0.0.1:7003/admin` for the local administrator. Find the generated password at `.local/admin/admin-password.txt`.

Edit site and category data in `data/db.json`. Preparation excludes entries marked `ownVisible` and their descendants from the public bundle. The source snapshot retains all entries. Other JSON files in `data/` define tags, search engines, themes and widgets.

`npm run build` produces the read-only static site in `dist/browser/` for Vercel and Netlify. `npm run build-gh-pages` produces `dist-pages/browser/` for GitHub Pages deployments under a repository path.

See [the Chinese README](README.md) for the code layout, [docs/operations.md](docs/operations.md) for local service details, [docs/brand.md](docs/brand.md) for branding and [docs/structure.md](docs/structure.md) for the directory rules.
