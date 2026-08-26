# Beacon Metrics provider-update demo (multi-provider)

Beacon Metrics is a deliberately small TypeScript SaaS billing-analytics fixture for the
Pramaan/Product Loop `provider.update` demo. It is the multi-provider companion to the single-hero
`provider-update-demo` ("Metric Harbor") seed. The application reads Stripe Checkout conversion data
in billing and analytics, builds Better Auth options through an injected callable matching
`betterAuth(options)`, prepares invoice email through a Resend-shaped seam, and validates its
configuration shape with semver plus a dotenv-text parser. Tests use inert SDK-shaped doubles; no
module performs I/O. The application test subprocess runs with Node's permission model enabled and
no network grant, so those tests cannot contact Stripe, Resend, Better Auth infrastructure, GitHub,
or any other external system.

This repository is intentionally **outdated on purpose**. Multiple providers are pinned behind their
current releases at authoring time so an automated dependency-update product has realistic scan and
update targets:

| Dependency | Pinned baseline | Latest known at authoring |
| --- | --- | --- |
| `stripe` | `^20.3.0` (locks 20.4.1) | v22 line — hero update surface below |
| `better-auth` | `1.6.18` | 1.7.2 |
| `dotenv` | `16.4.5` | 17.4.2 |
| `resend` | `6.8.0` | 6.24.0 |
| `semver` | `7.6.3` | 7.8.5 |

Only `better-auth`, `dotenv`, `resend`, and `semver` staleness is recorded as informational-only in
`seed-manifest.json` (`outdatedInventory`); it carries no validated update action and must not be
derived into automated changes by demo tooling.

The notification module never claims delivery (`deliveryClaimed: false`). Nothing here is production
code: there are no credentials, provider objects from real accounts, or customer data in the seed,
and this fixture exists only for product demos.

## Run the baseline

Use exactly Node `24.18.0` and pnpm `11.15.1`:

```sh
pnpm install --frozen-lockfile
pnpm test
```

`pnpm test` runs formatting, lint, syntax parsing, strict application typechecking, network-denied
tests, an offline frozen-lock dependency check, secret-shape scanning, deterministic seed checks,
and a package dry run. `skipLibCheck` is limited to third-party declarations because Better Auth's
cross-runtime types reference optional Bun and Cloudflare modules; all application and test code
remains under strict checking.

The pinned Product Loop alpha accepts a closed customer manifest with exactly one `test` script and
no separate development-dependency section. For that reason, the small set of local verification
tools is pinned alongside runtime packages in `dependencies`; `.tool-versions`, `.node-version`, and
`.nvmrc` pin Node and pnpm without widening the closed manifest.

## Hero provider-update identity

The hero update is the same Stripe decimal-string migration as the Metric Harbor seed, kept intact:
the canonical declaration says Stripe SDK versions below v21 are affected and identifies
`checkout.session.currency_conversion.fx_rate` plus generic decimal-string request/response fields.
The pinned Stripe pack recognizes only the exact typed response-read pattern used here and
intentionally invents no request field, constructor call, string conversion, codemod, or source
patch.

## Expected Stripe migration

The baseline declares `stripe: ^20.3.0` and locks affected `stripe@20.4.1`. Product Loop's validated
automatic candidate is intentionally one manifest edit:

```text
stripe: ^20.3.0  ->  stripe: >=21.0.1 <22.0.0
```

The two affected response reads are:

- `src/billing/checkout-settlement-rate.ts`
- `src/analytics/checkout-conversion-rate.ts`

Both must receive manual response-surface review because `fx_rate` changes from a string to
`Stripe.Decimal`. After the manifest edit, refresh `pnpm-lock.yaml`, update the Stripe test double
to construct the v21 decimal value, and make the two assertions compare its string representation.
Then run `pnpm test`. This is a small dependency/lock/test-fixture migration; the provider pack
does not claim an automatic application-source codemod.

`src/auth/dashboard-auth.ts`, `src/config/load-config.ts`, and
`src/notifications/send-invoice-email.ts` are unrelated domains that must remain untouched by the
Stripe change, and the informational outdated inventory must not be pulled into it either. Exact
affected, manual-verification, and untouched path sets are frozen in `seed-manifest.json` and
checked as part of `pnpm test`.

## Publication boundary

Bundle digests, verification digests, and reference commit identifiers are intentionally absent
from this seed manifest until a real authorized Product Loop run produces them; nothing is
fabricated locally. The local `main` commit and Git tree are resolved only after the
self-containing seed is committed:

```sh
git rev-parse refs/heads/main
git rev-parse refs/heads/main^{tree}
```

Suggested protected-main and `product-loop/live-demo-*` branch rules are documented in
`docs/repository-rules.md`. They allow a later authorized Product Loop run to create a new demo
branch without changing `main`. This seed does not push, create a remote branch, open a pull
request, register an App, use a key, call a provider, merge, or deploy.
