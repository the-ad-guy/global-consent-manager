// Custom JavaScript Variable
// Name: CJS - Block Tracking
//
// OPTIONAL — use as a Blocking Trigger (exception) on tags that don't
// support Consent Mode natively (Meta Pixel, TikTok Pixel, LinkedIn Insight,
// Hubspot Tracking, etc.). Returns true when the user should NOT be tracked.

function() {
  var gpc      = navigator.globalPrivacyControl === true;
  var optedOut = document.cookie.indexOf('consent_optout=1') !== -1;
  return gpc || optedOut;
}
