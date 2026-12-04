# wit-form

A React form library where every field is a Jotai atom. The library is in `src/`, tests in `test/`, and the docs site (Next.js + Fumadocs, including the landing page) in `docs/`, a pnpm workspace.

## Checks

Run before pushing: `pnpm run format:check`, `pnpm run typecheck`, `pnpm test`, `pnpm run build`, `pnpm run check-exports`. For docs changes also `pnpm --filter wit-form-docs typecheck` and `pnpm run docs:build`.

## Every change to the library (`src/`)

Merging to `main` publishes whatever version `package.json` has (`.github/workflows/release.yml`) and deploys the docs (`deploy-docs.yml`). So in the same PR:

1. Bump `version` in `package.json`: patch for fixes, minor for features or breaking changes while on 0.x. CI fails a PR into `main` that changes `src/` without a new version.
2. Add a `## <version>` section to `CHANGELOG.md`. It becomes the GitHub release notes, and CI checks for it.
3. Update the docs that describe the change: the guides and API pages in `docs/content/docs`, the examples in `docs/examples`, `README.md`, and the comparison page if it changes a row.
4. Update the landing page (`docs/components/home`) when it's a headline feature: the "New:" badge in `hero.tsx`, the feature cards, the FAQ. The version badge reads `package.json` by itself.
5. Keep the bundle size claim in step with the build (`pnpm run build` prints the gzipped size): `README.md`, `docs/content/docs/index.mdx`, `docs/content/docs/comparison.mdx`.

Don't publish by hand. If several PRs land before a release, one version bump can cover them.
