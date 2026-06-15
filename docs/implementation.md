# Implementation Plan

End-to-end setup for **Global Consent Management V2 (Google + Microsoft + GPC)** — the GTM tag template plus the companion Privacy Choices Pill widget that provides the user-facing opt-out path.

> **Scope note**
>
> This setup is designed to satisfy Google's technical Consent Mode v2 signal requirements and provide a practical opt-out path for US visitors. It is **not** a full legal compliance solution. It does not log individual consent decisions, does not include a first-visit GDPR consent banner, and does not constitute legal advice. For full privacy law compliance, consult qualified legal counsel and consider a commercial CMP.

---

## Architecture — what you'll build

```
┌──────────────────────────────────────────────────────────────────────┐
│ TAG 1 — "Consent Mode — Default"                                     │
│   Template:  Global Consent Management V2                            │
│   Command:   Default                                                 │
│   Trigger:   Consent Initialization — All Pages                      │
│   Purpose:   Baseline state on every page. Detects GPC + reads       │
│              consent_optout cookie. Applies the strongest applicable │
│              denial (Regional → YPC → GPC).                          │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ TAG 2 — "Consent Mode — Update"                                      │
│   Template:  Global Consent Management V2 (same template, new tag)   │
│   Command:   Update                                                  │
│   Trigger:   Custom Event = consent_update                           │
│   Purpose:   Applies the user's fresh opt-in/opt-out decision in     │
│              real time without a page reload.                        │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ TAG 3 — "Privacy Choices Pill"                                       │
│   Template:  Custom HTML (uses snippets/privacy-choices-pill.html)   │
│   Trigger:   All Pages                                               │
│   Purpose:   Injects a footer link / button / banner that opens an   │
│              opt-out modal. Writes consent_optout cookie + pushes    │
│              consent_update event. GPC-aware — modal shows different │
│              copy and only a Close button when GPC is active. Also   │
│              shows an optional GPC toast once per tab session.       │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Compliance context (verified 2026-06)

- **Google Consent Mode v2** — 4 primary signals (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`) + 3 legacy optional (`functionality_storage`, `personalization_storage`, `security_storage`). All supported.
- **Google's June 15, 2026 change** — Consent Mode becomes the sole control over GA4 → Ads data flow. Google Signals no longer serves as a backstop. Implementing this template gets accounts onto the explicit-signal path Google is steering everyone toward.
- **Microsoft Clarity** — uses the `consentv2` API with `ad_Storage` / `analytics_Storage` (capital S). The legacy `clarity('consent', true|false)` API is deprecated. Starting **2025-10-31** Clarity enforces consent signal requirements for EEA, UK, and Switzerland visitors.
- **Microsoft UET** — consent signals pushed via `window.uetq.push('consent', 'default'|'update', { ad_storage })`.
- **`url_passthrough` / `ads_data_redaction`** — set via `gtagSet()`.
- **GPC** — `navigator.globalPrivacyControl === true` (boolean). W3C / Privacy CG spec.
- **IAB US Privacy signal (`usprivacy`)** — deprecated 2024-01-31. Successor is the IAB Global Privacy Platform, cookie `_gpp`. This template's YPC field accepts either.

---

## Prerequisites

- Admin access to the destination GTM container with publish rights.
- Site footer or DOM access to embed the Privacy Choices Pill (or use the floating banner variant if no DOM access is possible).
- For clients using subdomains (www + apex, or any subdomain like `app.`, `shop.`, `blog.`): the registrable domain (e.g. `example.com`) for the `COOKIE_DOMAIN` config.

No third-party CMP required — this setup provides its own opt-out mechanism via the pill widget.

---

## Step 1 — Import the Template

1. GTM → **Templates → Tag Templates → New**.
2. Overflow menu (⋮) → **Import**.
3. Select [`template.tpl`](../template.tpl) from this repository.
4. **Save**. The template appears in the **Custom** tag gallery as *Global Consent Management V2 (Google & Microsoft + GPC)*.

---

## Step 2 — Create the GPC Custom JS Variable

The template's GPC detection feature reads from a Custom JS variable. The variable runs outside the sandbox and returns a boolean.

1. **Variables → New → Custom JavaScript**.
2. Name it: `CJS - GPC Signal`.
3. Paste:

   ```js
   function() {
     return navigator.globalPrivacyControl === true;
   }
   ```

4. Save.

Full snippet: [`snippets/cjs-gpc-signal.js`](../snippets/cjs-gpc-signal.js).

---

## Step 3 — Create the Default Tag

Purpose: set the baseline consent state **before any other tag fires**. Reads GPC and the opt-out cookie on every page load.

1. **Tags → New → Custom → Global Consent Management V2**.
2. Name it: `Consent Mode — Default`.
3. Configure:

   | Field | Value |
   |---|---|
   | Command | `Default` |
   | Wait for Update | `500` (up to `2000` for slow CMPs) |
   | Enable Microsoft Consent Mode | Check if using UET/Clarity |
   | **Default Consent Settings (fallback)** | Your baseline for "all other regions." For US-default-granted strategy: all 7 signals = `granted`. |
   | **Regional Default Overrides** | Add one row per region-set that differs from the fallback (see example below) |
   | **Enable GPC Detection** | Yes |
   | GPC Signal Variable | `{{CJS - GPC Signal}}` |
   | Keep functionality/security granted under GPC override | Yes (recommended) |
   | **Check for YPC / Opt-Out Signal** | Yes |
   | Cookie Name | `consent_optout` |
   | Opt-Out Value | `1` |
   | Match Mode | `exact` |
   | Pass Ad Click Info Through URLs | Yes (recommended) |
   | Redact Ads Data | Yes (recommended) |

   **Example Regional Defaults table:**

   | Region | ad_storage | ad_user_data | ad_personalization | analytics_storage | functionality | personalization | security |
   |---|---|---|---|---|---|---|---|
   | `gdpr` | denied | denied | denied | denied | granted | denied | granted |
   | `us-privacy` | denied | denied | denied | granted | granted | denied | granted |

4. **Advanced Settings → Tag Firing Priority:** `100`.
5. **Advanced Settings → Consent Settings:** *No additional consent required* (this tag sets consent).
6. **Triggering:** **Consent Initialization — All Pages** (built-in trigger). This is the only appropriate trigger.

> Do **not** use *All Pages / Initialization / DOM Ready* — they fire too late.

---

## Step 4 — Create the Update Tag

Purpose: apply the user's opt-in/opt-out choice in real time when they interact with the pill.

1. **Tags → New → Custom → Global Consent Management V2**.
2. Name it: `Consent Mode — Update`.
3. Configure:

   | Field | Value |
   |---|---|
   | Command | `Update` |
   | Enable Microsoft Consent Mode | Mirror the Default tag |
   | **Default Consent Settings** | Set each signal to match the *granted* state — this represents the "user accepted" payload. The Update tag's YPC check will automatically force denied if the cookie exists. |
   | **Enable GPC Detection** | Yes |
   | GPC Signal Variable | `{{CJS - GPC Signal}}` |
   | **Check for YPC / Opt-Out Signal** | Yes — same cookie name (`consent_optout`), same opt-out value (`1`) as the Default tag |
   | Pass Ad Click Info / Redact | mirror the Default tag |

4. **Advanced Settings → Tag Firing Priority:** `90`.
5. **Advanced Settings → Consent Settings:** *No additional consent required*.
6. **Triggering:** Create a new **Custom Event** trigger:
   - Trigger Type: **Custom Event**
   - Event Name: `consent_update`
   - Fires on: **All Custom Events**

---

## Step 5 — Add the Privacy Choices Pill

The pill widget provides the user-facing opt-out path. Open [`snippets/privacy-choices-pill.html`](../snippets/privacy-choices-pill.html) in your editor and edit the CONFIG block at the top before pasting into a GTM Custom HTML tag.

### Key configuration decisions

| Setting | Options | When to use |
|---|---|---|
| `STYLE` | `'text'` / `'button'` / `'banner'` | `'text'` for a footer link, `'button'` for a footer pill, `'banner'` for a fixed bottom-center floating card (use when you have no footer access or DOM control). |
| `DESTINATION` | `'modal'` / `'page'` | `'modal'` (default) opens an in-page dialog — no new page on the client's site needed. `'page'` navigates to `PAGE_URL` (typical: `/your-privacy-choices`). |
| `PAGE_URL` | Path string | Only used when `DESTINATION = 'page'`. Defaults to `/your-privacy-choices`. |
| `COOKIE_DOMAIN` | `''` (host-only) or `'.example.com'` (apex + subdomains) | **Critical for clients with subdomains.** Without a leading-dot domain, the opt-out cookie scopes to the exact hostname only — opt-out on `www.example.com` would not carry over to `shop.example.com`. |
| `BANNER_POSITION_H` | `'left'` / `'center'` / `'right'` | Only used when `STYLE = 'banner'`. Position of the floating card. |
| `BANNER_OFFSET_H` / `BANNER_OFFSET_V` | px values | Distance from chosen edge / bottom. `BANNER_OFFSET_H` is ignored when `BANNER_POSITION_H = 'center'`. |
| `BANNER_DISMISSIBLE` | `true` / `false` | Shows a ✕ that hides the banner for the session (sessionStorage-gated). |
| `GPC_TOAST_ENABLED` | `true` / `false` | When true, a small "GPC honored" toast appears at bottom-center on the first page of the tab session when GPC is detected (5s auto-dismiss, sessionStorage-gated). |

### GTM setup

1. **Tags → New → Custom HTML**.
2. Name it: `Privacy Choices Pill`.
3. Paste the **edited** pill HTML into the HTML field.
4. **Advanced Settings → Consent Settings:** *No additional consent required* (this is a UI-only tag).
5. **Triggering:** **All Pages**.

### What the pill does

- Renders the configured link/button/banner in the site footer (or floats it on the viewport in banner mode).
- On click, opens the modal (or navigates to the page, depending on `DESTINATION`).
- If GPC is detected at modal-open time: modal shows "Global Privacy Control detected" copy and only a Close button. No accept/opt-out toggle.
- If GPC is not detected: modal shows two equal buttons — "Accept All" and "Opt-Out of Tracking."
  - Accept All → deletes `consent_optout` cookie, pushes `consent_update` event with granted state.
  - Opt-Out of Tracking → writes `consent_optout=1` cookie (max-age 1 year), pushes `consent_update` event with denied state.
- GPC toast (if enabled): on first page of tab session when GPC is active, shows the toast for ~5 seconds. `sessionStorage.gpc_toast_shown` prevents repeats.

---

## Step 6 — Gate Your Marketing Tags on Consent

The template only sends **signals**. It does NOT block tags on its own. Tags that don't natively respect Consent Mode signals must be gated manually.

For every non-Google/Microsoft tag in the container:

1. Open the tag → **Advanced Settings → Consent Settings → Require additional consent for tag to fire**.
2. Tick the signal(s) the tag requires:

   | Tag type | Required signal(s) |
   |---|---|
   | Google Analytics 4 | `analytics_storage` (auto-respected) |
   | Google Ads Conversion / Remarketing | `ad_storage`, `ad_user_data`, `ad_personalization` (auto-respected) |
   | Floodlight | `ad_storage`, `ad_user_data` (auto-respected) |
   | Microsoft UET | `ad_storage` (handled by template) |
   | Microsoft Clarity | `analytics_storage` (handled by template) |
   | Meta Pixel, TikTok, LinkedIn, Pinterest, Reddit, Snapchat, X/Twitter, Quora, Bing UET | `ad_storage` |
   | HotJar, Mouseflow, FullStory, Crazy Egg, Heap, Mixpanel, Amplitude, Segment | `analytics_storage` |

For tags loaded outside GTM (hardcoded in the site's HTML), GTM gating won't apply. Either ask the developer to move them into GTM, or document the gap.

For non-Consent-Mode pixels that you want fully blocked on opt-out (rather than just signaling denied to them), use [`snippets/cjs-block-tracking.js`](../snippets/cjs-block-tracking.js) as a **Blocking Trigger Exception** on those tags.

---

## Step 7 — Preview & Verify

Enter **Preview** mode and run these checks:

### Flow A — Default (no opt-out, no GPC)
1. Load the homepage.
2. Debug panel: confirm `Consent Initialization` → `Consent Mode — Default` fires.
3. Network → `google-analytics.com/g/collect` → `gcs` parameter should match your expected state (`G111` = all granted, `G100` = all denied).
4. Check console for any sandbox permission errors.

### Flow B — Opt-out
1. Click the privacy choices link/button/banner.
2. Click "Opt-Out of Tracking" in the modal.
3. DevTools → Application → Cookies → confirm `consent_optout=1` with the correct domain attribute (verify against `COOKIE_DOMAIN` setting).
4. Reload the page.
5. `gcs` should now be `G100` (all denied).
6. Open any non-Google tag in GTM Preview → confirm "blocked by consent".

### Flow C — GPC
1. Enable GPC in browser:
   - **Brave:** GPC enabled by default.
   - **Firefox:** `about:config` → `privacy.globalPrivacyControl.enabled` = true.
   - **Chrome / Safari:** no native GPC; install a GPC-signalling extension.
2. Load homepage in a fresh tab.
3. If `GPC_TOAST_ENABLED = true`: bottom-center toast appears for ~5 seconds.
4. Navigate to a second page → toast should **not** reappear (sessionStorage gated).
5. Click privacy choices → modal shows "Global Privacy Control detected" copy with only a Close button.
6. `gcs` should be `G100`.

### Flow D — Regional
Use Preview's **Debug as region** feature to simulate different regions and confirm your Simple Table rules apply as expected.

---

## Step 8 — Publish

Container version message:

> Introduce Global Consent Management V2 (Google + Microsoft + GPC). Adds baseline consent state, regional defaults, GPC auto-detection, YPC opt-out cookie (`consent_optout`), and Privacy Choices Pill widget for user-facing opt-out.

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `gcs=G100` in every hit even when no opt-out | Check Regional Defaults — you may be in a region forced to denied. Or GPC is active (check `navigator.globalPrivacyControl` in console). |
| Opt-out works but doesn't carry across subdomains | `COOKIE_DOMAIN` in the pill is empty. Set it to `.example.com` (leading dot) to span apex + all subdomains. |
| Update tag doesn't fire when user clicks Accept/Opt-Out | Custom Event trigger name mismatch. Confirm it's exactly `consent_update`. |
| Opt-out persists but the pill keeps showing the toggle (not just Close button) | GPC is not active. The "Close button only" state is for GPC-detected sessions, not for users who've simply opted out via cookie. |
| GPC not detected in Firefox | Firefox requires `about:config` → `privacy.globalPrivacyControl.enabled` = true. |
| GPC toast appears on every page | Browser extension clearing sessionStorage. Verify `sessionStorage.gpc_toast_shown` persists. |
| Pill doesn't appear on some pages | Pill tag isn't triggering on those pages. Confirm trigger is set to **All Pages**, not a subset. |
| Clarity console warning "consent() called before script ready" | Ensure the Clarity script tag fires **after** the Default consent tag. This template does not load Clarity — you must add Clarity as a separate tag. |
| Permission error `Sandboxed code attempted to access "uetq"` | Re-check `access_globals` write permission for `uetq` in the template's Permissions tab. |
| Cache layer (WP Engine, etc.) seems to bypass cache after opt-out | Some hosts bypass cache on presence of any non-whitelisted cookie. Add `consent_optout` to the host's cookie ignore-list. |
