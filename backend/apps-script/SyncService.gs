/**
 * Personal OS — Idempotent Sync & Optimistic Conflict Detection Service
 */
function readSheetRecords_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  var values = sheet.getRange(2, 1, lastRow - 1, STANDARD_HEADERS.length).getValues();
  var records = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[0]) continue;
    try {
      var parsed = JSON.parse(row[6] || '{}');
      parsed.id = String(row[0]);
      parsed.version = Number(row[1] || 1);
      parsed.createdAt = String(row[2] || '');
      parsed.updatedAt = String(row[3] || '');
      parsed.deleted = Boolean(row[4]);
      parsed.deletedAt = row[5] ? String(row[5]) : null;
      records.push({ rowIndex: i + 2, record: parsed });
    } catch (_) {
      // skip malformed row
    }
  }
  return records;
}

function pushRecords_(mutations) {
  var ss = getSpreadsheet_();
  var applied = [];
  var conflicts = [];
  var errors = [];

  for (var i = 0; i < mutations.length; i++) {
    var item = mutations[i];
    var storeName = item.storeName;
    var record = item.record;
    var force = Boolean(item.force);

    var check = validateSyncRecord_(storeName, record);
    if (!check.valid) {
      errors.push({ id: record && record.id, storeName: storeName, error: check.error });
      continue;
    }

    var sheet = ss.getSheetByName(storeName);
    if (!sheet) {
      setupWorkbook();
      sheet = ss.getSheetByName(storeName);
    }

    var existingList = readSheetRecords_(sheet);
    var match = null;
    for (var j = 0; j < existingList.length; j++) {
      if (existingList[j].record.id === record.id) {
        match = existingList[j];
        break;
      }
    }

    // Optimistic conflict detection
    if (match && !force) {
      var remote = match.record;
      var sameTimestamp = remote.updatedAt === record.updatedAt && remote.version === record.version;
      if (sameTimestamp) {
        applied.push({ id: record.id, storeName: storeName, status: 'idempotent_noop' });
        continue;
      }
      if (remote.version > record.version || (remote.version === record.version && remote.updatedAt > record.updatedAt)) {
        conflicts.push({
          storeName: storeName,
          id: record.id,
          localRecord: record,
          remoteRecord: remote
        });
        continue;
      }
    }

    var rowData = [
      record.id,
      Number(record.version || 1),
      record.createdAt || new Date().toISOString(),
      record.updatedAt || new Date().toISOString(),
      Boolean(record.deleted),
      record.deletedAt || '',
      JSON.stringify(record)
    ];

    if (match) {
      sheet.getRange(match.rowIndex, 1, 1, STANDARD_HEADERS.length).setValues([rowData]);
    } else {
      sheet.appendRow(rowData);
    }
    applied.push({ id: record.id, storeName: storeName, status: 'saved', version: record.version });
  }

  return {
    status: 'ok',
    serverTime: new Date().toISOString(),
    applied: applied,
    conflicts: conflicts,
    errors: errors
  };
}

function pullRecords_(sinceIso) {
  var ss = getSpreadsheet_();
  var result = {};
  var count = 0;

  PERSONAL_OS_SHEETS.forEach(function (name) {
    if (name === 'SyncQueue') return;
    var sheet = ss.getSheetByName(name);
    if (!sheet) return;
    var rows = readSheetRecords_(sheet);
    var matched = [];
    for (var i = 0; i < rows.length; i++) {
      var rec = rows[i].record;
      if (!sinceIso || (rec.updatedAt && rec.updatedAt > sinceIso)) {
        matched.push(rec);
        count++;
      }
    }
    if (matched.length > 0) {
      result[name] = matched;
    }
  });

  return {
    status: 'ok',
    serverTime: new Date().toISOString(),
    recordCount: count,
    stores: result
  };
}
