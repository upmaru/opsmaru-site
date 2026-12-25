# Opsmaru site

The site for **[opsmaru.dev](https://opsmaru.dev)**. Opsmaru will manage a fleet: it registers machines that run Macus or Omacus, and creates virtual machines in your own cloud accounts.

The site is built with Astro and Tailwind CSS 4, and runs as a static-assets Cloudflare Worker named `opsmaru-site`. It follows the look and writing style of [upmaru.com](https://upmaru.com).

## Local development

Use Node.js 24 LTS (minimum 22.23.4) and npm.

```sh
npm ci
npm run dev
```

Astro prints the available development URL, normally `http://localhost:4321`. Fonts, styles and images are served locally. The only outside request is the Watchdog tracker (`t.watchdog.io`).

## Checks and previews

```sh
npm run check                 # Strict Astro / TypeScript checks
npm run build                 # Pre-render into dist/
npm run preview               # Preview the Astro build
npm run preview:worker        # Build and serve with local Wrangler
npm run deploy:check          # Build and validate Worker packaging, no upload

npx playwright install chromium
npm test                      # Desktop, mobile, and 320px mobile browser checks
```

The tests start a dedicated **local** Wrangler server on port 8791; that port must be free. They check the site as Workers serves it: headers, metadata, the `/macus` redirect, both themes, pausing the animation, layout from 320px to 1920px, WCAG AA rules, links and assets, the 404 page, and the page without JavaScript. Automated accessibility checks do not replace manual accessibility review.

## Deployment

`wrangler.jsonc` configures:

- Worker: `opsmaru-site`
- Production custom domain: `opsmaru.dev`
- Assets: `dist/`, with a real custom 404 (not an SPA fallback)
- Compatibility date: `2026-11-13`
- Workers observability and traces enabled
- `workers.dev` disabled for production, and preview URLs enabled
- An empty `previews` block, required by `npx wrangler preview`, which Workers Builds runs for non-production branches. Previews reuse the top-level assets. Each gets a `workers.dev` URL, which Cloudflare posts on the pull request. Anyone with the URL can open it, and Cloudflare tells search engines not to index it. `preview_urls` belongs to the Worker, so changing it takes effect on the next `npx wrangler deploy`, not on a preview build. To apply it without releasing the site, run `npx wrangler triggers deploy`

This is an entirely pre-rendered Astro site. Per [Cloudflare's static Astro guidance](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/#if-you-have-a-static-site), it does not need an SSR adapter, Worker handler, Node.js compatibility flag, runtime bindings, or secrets. Static requests do not execute application Worker code; do not expect custom application logs or spans for those requests.

Before deploying, confirm the intended Cloudflare account and that **opsmaru.dev is an active Cloudflare zone in that account**. The custom-domain deployment manages DNS and certificates; resolve any conflicting DNS record deliberately. Authenticate locally with Wrangler or provide an appropriately scoped Cloudflare API token through your deployment environment—never commit it.

```sh
npx wrangler login
npx wrangler whoami
npm run deploy:check
npm run deploy
```

Deployment is explicit: no Git push triggers a production deployment. The included GitHub Actions workflow only validates the site. For Workers Builds, use `npm run build` as the build command and `npx wrangler deploy` as the deploy command.

Security/cache response headers are in `public/_headers`. Scripts are deliberately emitted as external assets so `script-src 'self'` works without inline-script permission. The site has no API or compute backend; the drawings and the fleet table are illustrations, not live status. `public/theme.js` is a separate file for the same reason: it has to run before first paint, and inline scripts are blocked.

## Structure

```text
src/pages/index.astro             The page: fleet, your machines, cloud, control and status
src/pages/404.astro               Not-found page
src/layouts/Layout.astro          Head, metadata, header and footer
src/components/Hero.astro         Headline and the labelled ring drawing
src/components/FleetList.astro    Sketch of the fleet view, with sample data
src/components/CloudProviders.astro  Planned cloud providers
src/components/links.ts           Every outside link
src/brand/scene.mjs               Drawing parts, copied from upmaru-web
src/brand/fleet.mjs               The drawings for this site
src/brand/opsmaru.mjs             The Opsmaru mark
src/design/                       Tokens and the mark, copied from upmaru/design
src/styles/global.css             Shared styles that match upmaru-web
public/theme.js                   Light and dark theme
public/_redirects                 Sends /macus to upmaru.com
public/_headers                   Security and cache headers
scripts/sync-design.mjs           Updates the files copied from upmaru/design
scripts/opsmaru-mark.mjs          Writes the logo and browser icons
scripts/generate-social.mjs       Draws the 1200 × 630 social card
```

## Brand

Colors, type and app icons come from the private `upmaru/design` repository. Do not edit the copies here. To move to a newer version:

```sh
npm run design -- v0.5.0
```

The Opsmaru mark is drawn in `src/brand/opsmaru.mjs`: the original folded chevron with three lights set into it, one for each machine, inside the Upmaru ring. Near the end of the page, a larger copy passes one light from machine to machine. The pause button stops it, and with reduced motion all three lights stay on. After changing it, write the logo, favicons and touch icon again, then the social card:

```sh
npm run logo
```

After changing the headline, the logo, the tokens or the ring drawing, draw the social card again:

```sh
npm run social:generate
```

Write in sentence case, address the reader as "you", and use no slogans. In the drawings, the ring marks what the organization owns and cyan marks work in progress. Orchid status colors are only for approvals.

## What belongs here

- **This site covers Opsmaru only**: the fleet, registration, cloud machines and access.
- **Macus, Omacus and ExOS live on upmaru.com.** Link to their pages there. `/macus` redirects to [upmaru.com/products/macus](https://upmaru.com/products/macus).
- **Nothing in central Opsmaru has shipped.** Write about it in the future tense and keep the "Where Opsmaru is today" section current.
- **`upmaru/opsmaru` is private**, so do not link to it. The public plan for registration is the [Macus proposal](https://upmaru.com/docs/macus/proposals/add-central-registration).

The content comes from:

- Upmaru's private planning notes, for what each product is responsible for and how sign-in differs from registration.
- `upmaru/opsmaru`: `openspec/changes/add-compute-substrate`, `add-remote-api-and-oauth` and `add-cloud-host-provisioning`, for the registry, access and cloud machines. Choosing a machine automatically is deferred there, so the site lists it as later.
- `upmaru/macus`: `openspec/changes/add-central-registration`, for the `macus connect` and `macus disconnect` commands.
- `upmaru/upmaru-web`: the Opsmaru section of the home page, including the list of planned cloud providers.

Site repository: `git@github.com:upmaru/opsmaru-site.git`.
