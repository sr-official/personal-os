/**
 * Personal OS — Google Apps Script Web App Entry Point
 * Deploy as Web App: Execute as "Me", Access controlled by API Token.
 */
function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  var params = (e && e.parameter) || {};
  var action = params.action || 'ping';

  if (action === 'ping') {
    var auth = authorizeRequest_(params.token);
    if (!auth.ok) return jsonResponse_({ status: 'error', error: auth.error });
    return jsonResponse_({
      status: 'ok',
      service: 'Personal OS Apps Script Sync API',
      worksheets: PERSONAL_OS_SHEETS.length,
      serverTime: new Date().toISOString()
    });
  }

  return jsonResponse_({ status: 'error', error: 'Use POST for sync operations.' });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var auth = authorizeRequest_(body.token);
    if (!auth.ok) {
      return jsonResponse_({ status: 'error', error: auth.error });
    }

    var action = body.action || '';
    if (action === 'setup') {
      return jsonResponse_(setupWorkbook());
    }
    if (action === 'ping') {
      return jsonResponse_({
        status: 'ok',
        service: 'Personal OS Apps Script Sync API',
        worksheets: PERSONAL_OS_SHEETS.length,
        serverTime: new Date().toISOString()
      });
    }
    if (action === 'push') {
      var mutations = Array.isArray(body.mutations) ? body.mutations : [];
      return jsonResponse_(pushRecords_(mutations));
    }
    if (action === 'pull') {
      return jsonResponse_(pullRecords_(body.since || null));
    }

    return jsonResponse_({ status: 'error', error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ status: 'error', error: String(err && err.message ? err.message : err) });
  }
}
