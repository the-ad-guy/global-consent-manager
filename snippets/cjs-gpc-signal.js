// Custom JavaScript Variable
// Name: CJS - GPC Signal
//
// REQUIRED for the template's GPC Detection feature.
// Reference this variable as {{CJS - GPC Signal}} in the template's
// "GPC Signal Variable" field.

function() {
  return navigator.globalPrivacyControl === true;
}
