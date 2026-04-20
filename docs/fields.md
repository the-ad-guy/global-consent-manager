# Part 1 — Template UI Configuration (Fields)

These fields are exposed in the **Fields** tab of the GTM Template Editor. Field definitions in [`template.tpl`](template.tpl) match this spec exactly.

Legend:
- **Type** = GTM field type (`RADIO`, `TEXT`, `CHECKBOX`, `SELECT`, `SIMPLE_TABLE`, `LABEL`, `GROUP`)
- **Name** = internal parameter name used in the sandboxed code
- **Display Name** = label shown to the GTM user

---

## 1. Command (GROUP)

### 1.1 `command` — Command Type
- **Type:** `RADIO`
- **Display Name:** Command
- **Required:** yes
- **Default:** `default`
- **Options:**
  - `default` → "Set **Default** Consent State (fires once, before any tags)"
  - `update` → "Set **Update** Consent State (fires after user interacts with CMP)"
- **Help:** Choose `Default` for the page-load baseline. Choose `Update` to push the user's CMP decision.

### 1.2 `wait_for_update` — Wait For Update (ms)
- **Type:** `TEXT`
- **Display Name:** Wait For Update (milliseconds)
- **Default:** `500`
- **Validation:** positive integer
- **Enabling conditions:** `command` equals `default`
- **Help:** Google tags will wait this many ms for an `update` before firing with defaults. Typical: 500–2000.

---

## 2. Google Consent Mode v2 Signals (GROUP)

Shown when `command = update`, *and* used as the **fallback / All Other Regions** baseline when `command = default`.

Each of the seven signals is a `SELECT` with options: `granted`, `denied`, `(not set)`.

| # | Name | Display Name |
|---|------|--------------|
| 2.1 | `ad_storage` | Ad Storage |
| 2.2 | `ad_user_data` | Ad User Data |
| 2.3 | `ad_personalization` | Ad Personalization |
| 2.4 | `analytics_storage` | Analytics Storage |
| 2.5 | `functionality_storage` | Functionality Storage |
| 2.6 | `personalization_storage` | Personalization Storage |
| 2.7 | `security_storage` | Security Storage |

`(not set)` (empty string) causes the signal to be omitted from the GTM API call — useful for Update tags that only modify a subset of signals.

---

## 3. Regional Defaults (GROUP — `command = default` only)

### 3.1 `regional_defaults` — Regional Default States
- **Type:** `SIMPLE_TABLE`
- **Display Name:** Regional Default States
- **New-row defaults:** all signals `denied`, `region` blank
- **Columns:**
  | Column Name | Type | Display Name |
  |-------------|------|--------------|
  | `region` | TEXT | Region Code(s) — ISO 3166-2, e.g. `US`, `US-TX`, `US-CA`, `DE`. Comma-separated multiples allowed: `US-CA, US-TX`. |
  | `ad_storage` | SELECT (granted/denied) | Ad Storage |
  | `ad_user_data` | SELECT | Ad User Data |
  | `ad_personalization` | SELECT | Ad Personalization |
  | `analytics_storage` | SELECT | Analytics Storage |
  | `functionality_storage` | SELECT | Functionality Storage |
  | `personalization_storage` | SELECT | Personalization Storage |
  | `security_storage` | SELECT | Security Storage |
- **Help:** Add one row per region where the baseline differs from "All Other Regions." Example: row 1 `US` all-granted; row 2 `US-CA` mostly-denied.

### 3.2 Fallback signals — "All Other Regions"
The seven `SELECT` fields from **Section 2** act as the fallback baseline when `command = default`. The help text reflects this dual role.

---

## 4. Global Privacy Control (GROUP)

### 4.1 `enable_gpc` — Enable GPC Detection
- **Type:** `CHECKBOX`
- **Default:** checked
- **Help:** When enabled, the template reads `navigator.globalPrivacyControl`. If `true`, every marketing/analytics signal is forced to `denied`, overriding regional defaults.

### 4.2 `gpc_respect_security_functionality` — Keep Functionality & Security Granted Under GPC
- **Type:** `CHECKBOX`
- **Default:** checked
- **Enabling conditions:** `enable_gpc` = true
- **Help:** If checked, `functionality_storage` and `security_storage` stay `granted` even when GPC forces everything else to `denied`. Recommended — these are non-tracking signals required for the site to work.

---

## 5. Your Privacy Choices (YPC) Opt-Out (GROUP)

### 5.1 `enable_ypc` — Check for YPC / Opt-Out Signal
- **Type:** `CHECKBOX`
- **Default:** unchecked

### 5.2 `ypc_source` — Signal Source
- **Type:** `RADIO`
- **Options:**
  - `cookie` → "Cookie"
  - `localstorage` → "localStorage key"
- **Default:** `cookie`
- **Enabling conditions:** `enable_ypc` = true

### 5.3 `ypc_key` — Cookie Name / localStorage Key
- **Type:** `TEXT`
- **Display Name:** Key / Cookie Name
- **Enabling conditions:** `enable_ypc` = true
- **Validation:** non-empty
- **Help:** e.g. `_gpp` (modern IAB Global Privacy Platform), `usprivacy` (legacy), `OptanonConsent` (OneTrust), `privacy_optout` (custom).

### 5.4 `ypc_optout_value` — Opt-Out Value / Pattern
- **Type:** `TEXT`
- **Display Name:** Opt-Out Value (exact match or regex)
- **Default:** `1YYY`
- **Enabling conditions:** `enable_ypc` = true
- **Help:** Exact string to match, OR enter a value like `/opt[_-]?out|denied|1Y.*/i` to use as a regex.

### 5.5 `ypc_match_mode` — Match Mode
- **Type:** `SELECT`
- **Options:** `exact`, `contains`, `regex`
- **Default:** `exact`
- **Enabling conditions:** `enable_ypc` = true

---

## 6. Microsoft Platforms (GROUP)

### 6.1 `enable_uet` — Enable Microsoft UET Consent
- **Type:** `CHECKBOX`
- **Default:** checked
- **Help:** Pushes `ad_storage` to `window.uetq` using UET's consent API.

### 6.2 `enable_clarity` — Enable Microsoft Clarity Consent
- **Type:** `CHECKBOX`
- **Default:** checked
- **Help:** Calls `window.clarity('consent', true|false)`. Driven by `ad_storage` (granted = consent given).

---

## 7. Advanced (GROUP — collapsed by default)

### 7.1 `enable_logging` — Enable Debug Logging
- **Type:** `CHECKBOX`
- **Default:** unchecked
- **Help:** Writes a single object to `console.log` summarising the resolved state. Useful during staging.

### 7.2 `dataLayer_event_name` — dataLayer Event Name
- **Type:** `TEXT`
- **Default:** `super_consent_ready`
- **Help:** Fired after execution so downstream tags can trigger on it.
