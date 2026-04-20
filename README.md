# Global Consent Management V2 (Google & Microsoft + GPC)

A Google Tag Manager tag template implementing Google Consent Mode v2 and Microsoft Consent Mode (UET + Clarity) in a single tag, with built-in support for:

- **Regional Default Overrides** — different baselines per country or US state (including `gdpr`, `eea`, and `us-privacy` expansion tokens)
- **Global Privacy Control (GPC)** auto-detection via a Custom JS variable
- **Your Privacy Choices (YPC) / opt-out cookie** detection with configurable cookie name and match mode
- **`url_passthrough`** and **`ads_data_redaction`** via `gtagSet`
- A strict override hierarchy: **Regional Defaults → YPC Opt-Out → GPC**

## Quick overview

```
┌──────────────────────────────────────────────────────────────────┐
│  Consent Initialization  →  Consent Default tag fires            │
│    • Reads user's region (Google detects server-side)            │
│    • Checks GPC signal variable                                  │
│    • Checks opt-out cookie                                       │
│    • Applies the strongest applicable denial                     │
│                                                                  │
│  User changes consent  →  Consent Update tag fires               │
│    • Re-reads signals, applies new state via updateConsentState  │
└──────────────────────────────────────────────────────────────────┘
```

## Why this template

Existing community consent templates handle either Google or Microsoft, rarely both, and almost none handle GPC detection, per-region overrides, and opt-out cookie checks in a single tag with a defined override hierarchy. This template consolidates all four into one tag with minimal setup.

## Features

| Feature | Detail |
|---|---|
| Google Consent Mode v2 | All 7 signals: `ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`, `functionality_storage`, `personalization_storage`, `security_storage` |
| Microsoft UET | `window.uetq.push('consent', ...)` with ad_storage |
| Microsoft Clarity | `window.clarity('consentv2', { ad_Storage, analytics_Storage })` with automatic bootstrap when Clarity isn't loaded |
| Regional Default Overrides | Simple Table — each row = one region-set with its own 7 consent values |
| Predefined region tokens | `eea` (30 EEA countries), `gdpr` (EEA + GB + CH), `us-privacy` (20 US states with comprehensive privacy laws) |
| Custom regions | Any ISO 3166 code, comma-separated |
| GPC detection | Via required companion Custom JS variable `{{CJS - GPC Signal}}` |
| YPC opt-out cookie | Configurable cookie name, opt-out value, and match mode (exact / contains) |
| `url_passthrough` / `ads_data_redaction` | On by default (recommended by Google) |
| Optional dataLayer event | Pushes `gtm_consent_default` / `gtm_consent_update` for downstream tags |
| 16 built-in test scenarios | Covers fallback, regional, GPC, YPC, Microsoft, hierarchy, token expansion |

## Installation

### 1. Import this template into GTM

1. GTM workspace → **Templates** → **Tag Templates** → **New** → **⋮** → **Import**
2. Select the `template.tpl` file from this repo
3. Save

### 2. Create the required Custom JavaScript variable for GPC

In GTM, create a **Custom JavaScript variable** named `CJS - GPC Signal`:

```js
function() {
  return navigator.globalPrivacyControl === true;
}
```

The full snippet is at [`snippets/cjs-gpc-signal.js`](snippets/cjs-gpc-signal.js).

### 3. Create the two tag instances

**Consent Mode — Default** (fires on Consent Initialization):
- Command: `Default`
- Configure 7 signal dropdowns as your baseline
- Add rows to Regional Default Overrides for country-specific rules
- Enable GPC Detection, reference `{{CJS - GPC Signal}}` in the variable field
- Enable YPC if you want opt-out cookie detection
- Trigger: **Consent Initialization — All Pages**

**Consent Mode — Update** (fires on your CMP's consent-change event):
- Command: `Update`
- Mirror the Default tag's settings
- Trigger: Custom Event on whatever event your CMP pushes (e.g. `consent_update`)

Detailed walkthrough in [`docs/implementation.md`](docs/implementation.md).

## Configuration fields

Reference for every field in the template UI: [`docs/fields.md`](docs/fields.md).

## Permissions

The template requests the following GTM sandbox permissions:

- `access_consent` — read + write for all 7 Consent Mode signals
- `access_globals` — read/write for `dataLayer`, `uetq`, `clarity`, `clarity.q`, execute for `clarity.q.push`
- `get_cookies` — any (user supplies cookie name via field)
- `write_data_layer` — `url_passthrough`, `ads_data_redaction` (for `gtagSet`)
- `logging` — debug environment only

Full permission matrix and justification: [`docs/permissions.md`](docs/permissions.md).

## Companion assets

The template itself is a single file. These snippets are reference code users can copy-paste into their GTM container separately.

### Required

- [`snippets/cjs-gpc-signal.js`](snippets/cjs-gpc-signal.js) — **required** Custom JS variable for GPC detection. Without this variable created in GTM and referenced in the template's GPC Signal Variable field, GPC detection silently no-ops.

### Optional

- [`snippets/cjs-block-tracking.js`](snippets/cjs-block-tracking.js) — combined GPC + opt-out variable. Use as a Blocking Trigger (exception) on Meta/TikTok/LinkedIn/etc. pixels that don't support Consent Mode natively.
- [`snippets/gpc-acknowledgment-banner.html`](snippets/gpc-acknowledgment-banner.html) — Custom HTML tag that shows a one-time "GPC Signal Active" toast when GPC is detected. Triggers on the `gpc_acknowledged` dataLayer event that the template pushes.
- [`snippets/privacy-choices-pill.html`](snippets/privacy-choices-pill.html) — Custom HTML tag for a configurable "Your Privacy Choices" footer pill with an opt-out modal. Writes the `consent_optout` cookie and pushes `consent_update` to dataLayer on click.

> **Important:** None of these snippets are installed automatically when the template is imported. Users must create them manually in their GTM container (Custom JavaScript variables, Custom HTML tags) and copy the code from this repo.

## Tests

The template includes 16 test scenarios in the `___TESTS___` section. In the template editor, click **Tests → Run Tests** to verify everything works correctly. All tests use only sandbox-compatible APIs.

## Compatibility

- GTM Web container only (`containerContexts: ["WEB"]`)
- Browser support: anything that supports Google Consent Mode v2 (modern browsers)
- No external dependencies or network requests beyond what Google/Microsoft themselves make

## Override hierarchy (weakest to strongest)

```
1. Fallback signals (top-level dropdowns)
2. Regional Default Overrides (Simple Table rows)
3. YPC opt-out cookie (forces all tracking to denied)
4. GPC signal via variable (forces all tracking to denied)
```

GPC beats YPC cookie only in the "override_applied" reporting — both produce identical consent states. Both beat regional rules. Regional rules beat the fallback.

## Version

See [`CHANGELOG.md`](CHANGELOG.md).

## License

Apache License 2.0 — see [`LICENSE`](LICENSE).

## Support

Issues and questions: [GitHub Issues](https://github.com/the-ad-guy/global-consent-manager/issues).

This template is not affiliated with or endorsed by Google or Microsoft. Use of their consent APIs is subject to their respective terms of service.
