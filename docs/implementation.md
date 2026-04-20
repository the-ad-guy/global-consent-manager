# Implementation Plan

End-to-end setup for **Advanced Consent Mode v2 (Google + Microsoft + GPC)** — including the opt-out flow and the optional GPC acknowledgment banner.

---

## Architecture — what you'll build

```
┌──────────────────────────────────────────────────────────────────────┐
│ TAG 1 — "Consent Mode — Default"                                     │
│   Template:  Advanced Consent Mode v2                                │
│   Command:   Default                                                 │
│   Trigger:   Consent Initialization — All Pages                      │
│   Purpose:   Baseline state on every page. Detects GPC + reads       │
│              consent_optout cookie. Pushes gpc_acknowledged event    │
│              when GPC is active.                                     │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ TAG 2 — "Consent Mode — Update"                                      │
│   Template:  Advanced Consent Mode v2 (same template, new instance)  │
│   Command:   Update                                                  │
│   Trigger:   Custom Event = privacy_choice_updated                   │
│   Purpose:   Applies the user's fresh opt-out decision in real time  │
│              without a page reload.                                  │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ YOUR SITE — /your-privacy-choices page                               │
│   Source:    privacy-page-snippet.html                               │
│   Purpose:   Opt-out slider. On flip: writes consent_optout cookie + │
│              localStorage, pushes privacy_choice_updated event.      │
└──────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────┐
│ TAG 3 (optional) — "GPC Acknowledgment Banner"                       │
│   Template:  Custom HTML (uses gpc-banner-snippet.html)              │
│   Trigger:   Custom Event = gpc_acknowledged                         │
│   Purpose:   One-time toast per tab session when GPC is detected.    │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Compliance context (verified 2026-04)

- **Microsoft Clarity** — uses the `consentv2` API with `ad_Storage` / `analytics_Storage` (capital S). The legacy `clarity('consent', true|false)` API is deprecated. Starting **2025-10-31** Clarity enforces consent signal requirements for EEA, UK, and Switzerland visitors. This template sends `consentv2` on every firing when Microsoft is enabled.
- **Microsoft UET** — consent signals pushed via `window.uetq.push('consent', 'default'|'update', { ad_storage })`.
- **Google Consent Mode v2** — 4 primary signals (`ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`) + 3 legacy optional (`functionality_storage`, `personalization_storage`, `security_storage`). All supported.
- **`url_passthrough` / `ads_data_redaction`** — set via `gtagSet()`.
- **GPC** — `navigator.globalPrivacyControl === true` (boolean). W3C / Privacy CG spec.
- **IAB US Privacy signal (`usprivacy`)** — deprecated 2024-01-31. Successor is the IAB Global Privacy Platform, cookie `_gpp`. This template's YPC field accepts either.

---

## Prerequisites

- Admin access to the destination GTM container.
- Ability to publish an HTML page on your site (for the opt-out slider).
- Footer link spot reserved for **"Your Privacy Choices"**.

No third-party CMP required — this setup provides its own opt-out mechanism.

---

## Step 1 — Import the Template

1. GTM → **Templates → Tag Templates → New**.
2. Overflow menu (⋮) → **Import**.
3. Select [`Advanced Consent Mode v2 (Google + Microsoft + GPC).tpl`](Advanced%20Consent%20Mode%20v2%20%28Google%20+%20Microsoft%20+%20GPC%29.tpl).
4. **Save**. The template appears in the **Custom** tag gallery as *Advanced Consent Mode v2 (Google + Microsoft + GPC)*.

---

## Step 2 — Create the Default Tag

Purpose: set the baseline consent state **before any other tag fires**. Reads GPC and the opt-out cookie on every page load.

1. **Tags → New → Custom → Advanced Consent Mode v2**.
2. Name it: `Consent Mode — Default`.
3. Configure:

   | Field | Value |
   |---|---|
   | Command | `Default` |
   | Wait for Update | `500` (up to `2000` for slow CMPs) |
   | Enable Microsoft Consent Mode | ✅ (if using UET/Clarity) |
   | **Default Consent Settings (fallback)** | "All Other Regions" baseline — typically *everything denied except `functionality_storage` and `security_storage`* |
   | **Regional Default Overrides** | Add one row per region-set that differs from the fallback (see example below) |
   | **Enable GPC Detection** | ✅ |
   | Keep functionality/security granted under GPC override | ✅ |
   | **Check for YPC / Opt-Out Signal** | ✅ |
   | Cookie Name | `consent_optout` |
   | Opt-Out Value | `1` |
   | Match Mode | `exact` |
   | Pass Ad Click Info Through URLs | ✅ (recommended) |
   | Redact Ads Data | ✅ (recommended) |

   **Example Regional Defaults table:**

   | Region | ad_storage | ad_user_data | ad_personalization | analytics_storage | functionality | personalization | security |
   |---|---|---|---|---|---|---|---|
   | `gdpr, CH` | denied | denied | denied | denied | granted | denied | granted |
   | `us-privacy` | denied | denied | denied | granted | granted | denied | granted |
   | `US` | granted | granted | granted | granted | granted | granted | granted |

4. **Advanced Settings → Tag Firing Priority:** `100`.
5. **Advanced Settings → Consent Settings:** *No additional consent required* (this tag sets consent).
6. **Triggering:** **Consent Initialization — All Pages** (built-in trigger). This is the only appropriate trigger.

> ⚠️ Do **not** use *All Pages / Initialization / DOM Ready* — they fire too late.

---

## Step 3 — Create the Update Tag

Purpose: apply the user's opt-out choice in real time when they flip the slider on your Privacy Choices page.

1. **Tags → New → Custom → Advanced Consent Mode v2**.
2. Name it: `Consent Mode — Update`.
3. Configure:

   | Field | Value |
   |---|---|
   | Command | `Update` |
   | Enable Microsoft Consent Mode | ✅ (mirror the Default tag) |
   | **Default Consent Settings** | Set each signal to match the *default-granted* state for users who have **not** opted out (the Update tag's YPC check will automatically force denied if the cookie exists) |
   | **Enable GPC Detection** | ✅ |
   | **Check for YPC / Opt-Out Signal** | ✅ — same cookie name (`consent_optout`), same opt-out value (`1`) as the Default tag |
   | Pass Ad Click Info / Redact | mirror the Default tag |

4. **Advanced Settings → Tag Firing Priority:** `90`.
5. **Advanced Settings → Consent Settings:** *No additional consent required*.
6. **Triggering:** Create a new **Custom Event** trigger:
   - Trigger Type: **Custom Event**
   - Event Name: `privacy_choice_updated`
   - Fires on: **All Custom Events**

---

## Step 4 — Build the Your Privacy Choices Page

1. Copy [`privacy-page-snippet.html`](privacy-page-snippet.html) into your site as a new page — typical path `/your-privacy-choices`.
2. Adjust the CSS to match your design system (fonts, colours, spacing).
3. Link to it from your site footer with visible text **"Your Privacy Choices"** (required phrasing under CPRA regulations in California).
4. Verify the page works:
   - Load the page, flip the slider ON.
   - Open DevTools → Application → Cookies → `consent_optout` should be `1`.
   - Application → Local Storage → `consent_optout` should be `1`.
   - Console → type `dataLayer` → last entry should be `{ event: 'privacy_choice_updated', privacy_choice: 'opt_out' }`.
   - Flip the slider OFF → cookie should be deleted, localStorage key removed, new dataLayer event pushed with `opt_in`.

### How the persistence works

```
Day 1  →  User visits /your-privacy-choices, flips slider ON
       →  Cookie `consent_optout=1` written (max-age 1 year)
       →  Tag 2 fires → updateConsentState(denied)

Day 2  →  User returns to homepage
       →  Browser sends cookie `consent_optout=1` with the request
       →  Tag 1 fires → reads cookie → YPC override → denied
       →  Every Google/Microsoft tag on the page respects denied state

Day 366 →  Cookie expires, user sees default state again unless they re-opt-out
```

The Tag 1 cookie read happens before any tracking tag fires, because Tag 1 runs on the **Consent Initialization** event — GTM's earliest trigger.

---

## Step 5 — (Optional) GPC Acknowledgment Banner

Shows a one-time "GPC Signal Active: Your opt-out preference has been applied" toast at the bottom of the screen when GPC is detected. Purely informational — the site is already GPC-compliant via Tag 1 whether or not this banner exists.

1. **Tags → New → Custom HTML**.
2. Name it: `GPC Acknowledgment Banner`.
3. Paste the entire `<script>` block from [`gpc-banner-snippet.html`](gpc-banner-snippet.html) into the HTML field.
4. **Advanced Settings → Tag firing options:** *Once per page*.
5. **Advanced Settings → Consent Settings:** *No additional consent required*.
6. **Triggering:** Create a **Custom Event** trigger:
   - Event Name: `gpc_acknowledged`
7. Save and publish.

Session behaviour: `sessionStorage.getItem('gpc_banner_shown')` gates rendering. Shows once per tab session (close tab + reopen = shows again). Auto-dismisses after 6 seconds.

---

## Step 6 — Gate Your Marketing Tags on Consent

For every Google / Microsoft marketing tag in the container (GA4, Google Ads, Floodlight, UET, Meta via sGTM, Clarity if loaded separately):

1. Open the tag → **Advanced Settings → Consent Settings → Require additional consent for tag to fire**.
2. Tick the signals that tag requires:

   | Tag | Required signals |
   |---|---|
   | Google Analytics 4 | `analytics_storage` |
   | Google Ads Conversion / Remarketing | `ad_storage`, `ad_user_data`, `ad_personalization` |
   | Microsoft UET | `ad_storage` |
   | Microsoft Clarity (if loaded as a separate tag) | `analytics_storage` |
   | Floodlight | `ad_storage`, `ad_user_data` |

This is defense-in-depth — even if the Update tag has a bug, Google's native gating still suppresses the tracker.

---

## Step 7 — Preview & Verify

Enter **Preview** mode and run these checks:

### Normal (no opt-out)
1. Load the homepage.
2. Debug panel: confirm `Consent Initialization` → `Consent Mode — Default` fires.
3. Console → `dataLayer` → look for `gtm.load` after `setDefaultConsentState`.
4. Network → search for `google-analytics.com/g/collect` → open the request → `gcs` parameter should match your expected state (`G111` = all granted, `G100` = all denied).

### Opt-out flow
1. Navigate to `/your-privacy-choices`.
2. Flip the slider ON.
3. Debug panel: confirm `privacy_choice_updated` event fires → `Consent Mode — Update` tag fires.
4. Check cookie in DevTools → `consent_optout=1`.
5. Navigate to the homepage (or any other page).
6. Debug panel: `Consent Mode — Default` fires again → this time `Enable debug logging` shows `override_applied: 'ypc'`.
7. `gcs` parameter should now be `G100`.

### GPC flow
1. Enable GPC in your browser:
   - **Brave:** Settings → Shields → GPC enabled by default
   - **Firefox:** `about:config` → `privacy.globalPrivacyControl.enabled` = true
   - **Chrome / Safari:** no native GPC; install a GPC-signalling extension
2. Load the homepage.
3. Debug panel: `Consent Mode — Default` fires → debug log shows `override_applied: 'gpc'`.
4. If Tag 3 is installed: the acknowledgment banner appears at the bottom for 6 seconds.
5. Navigate to another page in the same tab → banner does **not** appear again (sessionStorage gated).
6. Close the tab, reopen → banner appears again.

### Regional
Use Preview's **Debug as region** feature to simulate different regions and confirm your Simple Table rules apply as expected.

---

## Step 8 — Publish

Container version message:

> Introduce Advanced Consent Mode v2 (Google + Microsoft + GPC). Adds baseline consent state, regional defaults (US / US-privacy-states / gdpr), GPC auto-detection, Your Privacy Choices opt-out cookie (`consent_optout`), and optional GPC acknowledgment banner.

---

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `gcs=G100` in every hit even when no opt-out | Check Regional Defaults — you may be in a region forced to denied. Or GPC is active (check `navigator.globalPrivacyControl` in console). |
| Opt-out slider flips but tracking continues | Update tag not firing — verify Custom Event trigger name matches exactly `privacy_choice_updated`. Check Preview for the event. |
| Opt-out works on the privacy page but not on next page | Cookie not being written with `path=/`. Open DevTools → Cookies → confirm `consent_optout` exists with path `/`. |
| GPC not detected in Firefox | Firefox requires `about:config` → `privacy.globalPrivacyControl.enabled` = true. |
| GPC banner appears on every page instead of once | `sessionStorage` being cleared mid-session (extensions? test mode?). Confirm the key `gpc_banner_shown` is set after first view. |
| GPC banner never appears | Tag 3 not triggering. Confirm the Custom Event trigger name is exactly `gpc_acknowledged` and that Tag 1 has **Enable GPC Detection** checked. |
| Clarity console warning "consent() called before script ready" | Ensure the Clarity script tag fires **after** the Default consent tag. This template does not load Clarity — you must add Clarity as a separate tag. |
| Permission error `Sandboxed code attempted to access "uetq"` | Re-check `access_globals` write permission for `uetq` in the template's Permissions tab. |
