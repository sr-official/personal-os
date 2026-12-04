/**
 * Personal OS — Apps Script Authentication & Record Validation
 * Secrets are stored exclusively in Script Properties (PERSONAL_OS_API_TOKEN).
 */
function constantTimeEquals_(a, b) {
  var strA = String(a || '');
  var strB = String(b || '');
  if (strA.length !== strB.length || strA.length === 0) return false;
  var diff = 0;
  for (var i = 0; i < strA.length; i++) {
    diff |= strA.charCodeAt(i) ^ strB.charCodeAt(i);
  }
  return diff === 0;
}

function authorizeRequest_(token) {
  var expected = PropertiesService.getScriptProperties().getProperty('PERSONAL_OS_API_TOKEN');
  if (!expected) {
    return { ok: false, error: 'Server token not configured in Script Properties (PERSONAL_OS_API_TOKEN).' };
  }
  if (!constantTimeEquals_(token, expected)) {
    return { ok: false, error: 'Unauthorized: invalid access token.' };
  }
  return { ok: true };
}

function validateSyncRecord_(storeName, record) {
  if (PERSONAL_OS_SHEETS.indexOf(storeName) === -1) {
    return { valid: false, error: 'Invalid worksheet name: ' + storeName };
  }
  if (!record || typeof record !== 'object' || !record.id) {
    return { valid: false, error: 'Record must be an object with a unique UUID id.' };
  }
  if (typeof record.version !== 'number' || record.version < 1) {
    return { valid: false, error: 'Record must include a valid numeric version >= 1.' };
  }
  return { valid: true };
}
