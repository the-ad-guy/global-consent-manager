# Changelog

All notable changes to this template are documented here.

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
