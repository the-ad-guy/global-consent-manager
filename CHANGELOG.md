# Changelog

All notable changes to this template are documented here.

## [1.1.0] - 2026-06-15

### Added — Privacy Choices Pill enhancements

- `COOKIE_DOMAIN` config option for subdomain-spanning opt-out persistence
- `DESTINATION` flag — switch between in-page modal and dedicated `/your-privacy-choices` page
- Banner `STYLE` variant — fixed bottom-center floating card for sites without footer access
- `BANNER_POSITION_H` and `BANNER_OFFSET_*` controls for fine-grained placement
- `BANNER_DISMISSIBLE` flag for an optional close (✕) affordance on the banner
- GPC-aware modal — auto-renders different copy and shows only a Close button when GPC is detected at modal open
- Built-in GPC toast (`GPC_TOAST_ENABLED`) — auto-dismissing notification once per tab session, sessionStorage-gated
- Restructured config block with per-setting "Applies to / Valid values / Default" headers
- Style / destination / position decision matrix at top of pill file

### Changed

- Modal copy rewritten to remove "sale and sharing" language (most operators do not sell data; copy now references advertising / analytics tracking instead)
- Cookie set/delete now use matching domain attribute (prevents stale-cookie issues on opt-in if a custom `COOKIE_DOMAIN` was set)
- `localStorage` mirror of the opt-out state removed from the pill — cookie is the single source of truth read by the template

### Documentation

- Added disclaimer clarifying this is **not** a legal compliance or data governance platform
- README updated to reflect new pill features
- Template description (in `template.tpl`) updated with the same disclaimer

### Notes for existing deployments

- The v1.0.0 pill HTML is forward-compatible — existing installs continue to work, the new flags simply default to backward-compatible behavior unless explicitly set.
- The standalone `gpc-acknowledgment-banner.html` snippet remains in the repo but is now redundant for any deployment using the pill (which has the GPC toast built in). Kept for users who want the toast without the pill.

---

## [1.0.0] - 2026-04-20

### Initial public release

- Google Consent Mode v2 with all 7 signals
- Microsoft UET consent via `uetq` queue
- Microsoft Clarity Consent V2 API (`consentv2` with `ad_Storage` / `analytics_Storage`)
- Regional Default Overrides via Simple Table
- Predefined region tokens: `eea`, `gdpr` (EEA + GB + CH), `us-privacy` (20 US states)
- Comma-separated custom region support
- GPC detection via Custom JS variable reference
- YPC opt-out cookie detection with exact/contains match modes
- `url_passthrough` and `ads_data_redaction` via `gtagSet` (on by default)
- Optional `gtm_consent_default` / `gtm_consent_update` dataLayer event
- 16 built-in test scenarios
- Override hierarchy: Regional → YPC → GPC
- Optional functionality/security preservation under override
