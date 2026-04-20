# Part 3 — Permissions Manifest (Finalized, v2)

Every permission below is **explicitly consumed by a `queryPermission()` call in [`code.js`](code.js)**. If you strip any of these out of the template's **Permissions** tab, the corresponding feature self-disables gracefully (via the `queryPermission` guards) rather than throwing a sandbox error.

---

## 1. `access_consent` (required)

Enables `setDefaultConsentState` and `updateConsentState`. All seven Consent Mode v2 signals are listed with **read + write = true**. The code runs a preflight (`canWriteAllConsent`) that calls `queryPermission('access_consent', <signal>, 'write')` for every signal; if any one is missing the tag calls `gtmOnFailure()` and exits.

| Consent Type | Read | Write |
|--------------|:----:|:-----:|
| `ad_storage`                | ✅ | ✅ |
| `ad_user_data`              | ✅ | ✅ |
| `ad_personalization`        | ✅ | ✅ |
| `analytics_storage`         | ✅ | ✅ |
| `functionality_storage`     | ✅ | ✅ |
| `personalization_storage`   | ✅ | ✅ |
| `security_storage`          | ✅ | ✅ |

---

## 2. `access_globals` (required)

Each entry maps to a `copyFromWindow` / `setInWindow` / `callInWindow` / `createQueue` call.

| Key | Read | Write | Execute | Consumed by |
|-----|:----:|:-----:|:-------:|-------------|
| `dataLayer`        | ✅ | ✅ |   | `createQueue('dataLayer')` for Microsoft consent event, `gpc_acknowledged` event, and optional `gtm_consent_*` events |
| `uetq`             | ✅ | ✅ |   | `createQueue('uetq')` for Microsoft UET consent API |
| `clarity`          | ✅ | ✅ |   | `copyFromWindow('clarity')` + `setInWindow('clarity', ...)` bootstrap |
| `clarity.q`        | ✅ | ✅ |   | `createQueue('clarity.q')` bootstrap |
| `clarity.q.push`   |   |   | ✅ | `callInWindow('clarity.q.push', arguments)` inside the bootstrap stub |

### Why `navigator.globalPrivacyControl` is NOT listed

GTM's permission validator rejects any `access_globals` key that starts with a name predefined on the `Window` object (`navigator`, `location`, `document`, `localStorage`, etc.) — those are built-in browser globals, not custom template globals. Since the manifest can't declare them, the template relies on the sandbox's implicit read access for browser-native Window properties when calling `copyFromWindow('navigator.globalPrivacyControl')`. This is the same pattern used by community templates that read `navigator.userAgent` / `navigator.language` for user-agent detection.

### Why `localStorage.getItem` is NOT listed

Same validator rule. The template is **cookie-only** for YPC detection — localStorage reads would require a permission entry that GTM rejects. The [`privacy-page-snippet.html`](privacy-page-snippet.html) still writes both cookie AND localStorage as a defensive redundancy, but the template reads only the cookie.

---

## 3. `get_cookies` (required if YPC cookie source is used)

**`cookieAccess: "any"`** — the cookie name is user-supplied in the GTM UI (`data.ypc_key`), so the manifest must be open-ended. A `specific` allow-list would cause `queryPermission('get_cookies', <name>)` to return `false` for any cookie not hard-coded in the template, silently disabling YPC for most CMPs (Cookiebot, Usercentrics, CookieYes, custom banners, etc.).

Runtime safety net: `isYpcOptOut()` still calls `queryPermission('get_cookies', key)` before every read, so stripping the permission entirely fails closed.

---

## 4. `logging` (required)

| Environment | Permission |
|-------------|------------|
| `debug`     | ✅ allow (Preview only) |

`logToConsole` calls are further gated by the `enable_logging` UI toggle, so production never emits output unless explicitly turned on.

---

## 5. Permissions NOT required

The following were considered and explicitly rejected:

| Permission | Why not |
|------------|---------|
| `set_cookies` | The template doesn't set cookies. If you later extend it to remember a GPC/YPC detection, add `set_cookies` + `queryPermission('set_cookies', <name>, <domain>, <secure>, <session>)`. |
| `send_pixel`, `inject_script` | No network IO or script injection performed. |
| `access_globals` for `uetq`, `clarity`, `google_tag_data` | Replaced with dataLayer-event pattern. |
| `read_data_layer` | We only write to dataLayer, never read from it inside the template. Inputs come in through the `data` object. |
| `read_container_data` | Not used. |

---

## 6. Permission-to-code cross-reference (audit table)

| Permission Call | Line (logical) | Purpose |
|-----------------|----------------|---------|
| `queryPermission('access_globals', 'readwrite', 'dataLayer')`                   | module init | Gate `createQueue('dataLayer')` |
| `queryPermission('access_consent', <signal>, 'write')` × 7                      | `canWriteAllConsent()` | Preflight before `setDefaultConsentState` / `updateConsentState` |
| `queryPermission('access_globals', 'read', 'navigator.globalPrivacyControl')`   | `isGpcActive()` | Gate `copyFromWindow` for GPC |
| `queryPermission('access_globals', 'execute', 'localStorage.getItem')`          | `isYpcOptOut()` | Gate `callInWindow('localStorage.getItem', …)` |
| `queryPermission('get_cookies', <key>)`                                         | `isYpcOptOut()` | Gate `getCookieValues(...)` |

Every sensitive call in the file is covered. No unguarded sandbox API remains.
