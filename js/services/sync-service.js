/* Personal OS — Google Sheets Apps Script Sync & Conflict Resolution Service */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.services = PersonalOS.services || {};

  const TOKEN_STORAGE_KEY = 'personal_os_sync_token';
  let sessionToken = '';

  function getActiveToken() {
    if (sessionToken) return sessionToken;
    if (PersonalOS.utils && PersonalOS.utils.storage) {
      return PersonalOS.utils.storage.get(TOKEN_STORAGE_KEY, '');
    }
    return '';
  }

  function validateEndpointUrl(url) {
    if (!url || typeof url !== 'string') return false;
    try {
      const parsed = new URL(url.trim());
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com')
      );
    } catch (_) {
      return false;
    }
  }

  function getConfig() {
    const keys = PersonalOS.CONFIG.STORAGE_KEYS;
    return {
      endpointUrl: PersonalOS.utils.storage.get(keys.SYNC_ENDPOINT_URL, ''),
      lastSyncAt: PersonalOS.utils.storage.get(keys.SYNC_LAST_AT, ''),
      hasToken: Boolean(getActiveToken())
    };
  }

  function saveConfig(endpointUrl, token) {
    const cleaned = String(endpointUrl || '').trim();
    if (cleaned && !validateEndpointUrl(cleaned)) {
      throw new Error('Sync endpoint must be a valid https://script.google.com/... Web App URL.');
    }
    PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.SYNC_ENDPOINT_URL, cleaned);
    if (typeof token === 'string' && token.trim().length > 0) {
      sessionToken = token.trim();
      PersonalOS.utils.storage.set(TOKEN_STORAGE_KEY, sessionToken);
    }
    return getConfig();
  }

  function clearSessionToken() {
    sessionToken = '';
    if (PersonalOS.utils && PersonalOS.utils.storage) {
      PersonalOS.utils.storage.remove(TOKEN_STORAGE_KEY);
    }
  }

  function reconcileRecords(localRecord, remoteRecord) {
    if (!localRecord) return { decision: 'take_remote', reason: 'missing_local' };
    if (!remoteRecord) return { decision: 'keep_local', reason: 'missing_remote' };

    const lVer = Number(localRecord.version || 1);
    const rVer = Number(remoteRecord.version || 1);
    const lTime = String(localRecord.updatedAt || '');
    const rTime = String(remoteRecord.updatedAt || '');

    if (lVer === rVer && lTime === rTime) {
      return { decision: 'noop', reason: 'identical' };
    }
    if (localRecord.syncStatus === 'synced' && rVer >= lVer) {
      return { decision: 'take_remote', reason: 'clean_fast_forward' };
    }
    if (rVer > lVer && localRecord.syncStatus !== 'synced') {
      return { decision: 'conflict', reason: 'diverged_versions' };
    }
    if (lVer > rVer) {
      return { decision: 'keep_local', reason: 'local_newer' };
    }
    if (rTime > lTime) {
      return { decision: 'conflict', reason: 'same_version_different_timestamp' };
    }
    return { decision: 'keep_local', reason: 'local_timestamp_newer' };
  }

  async function postToAppsScript(action, payload = {}) {
    const cfg = getConfig();
    const token = getActiveToken();
    if (!validateEndpointUrl(cfg.endpointUrl)) {
      throw new Error('Google Apps Script Web App URL is not configured.');
    }
    if (!token) {
      throw new Error('Enter your Apps Script access token in Settings.');
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Offline — changes remain safely queued in IndexedDB.');
    }

    const response = await fetch(cfg.endpointUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action, token }, payload))
    });

    if (!response.ok) {
      throw new Error(`Sync HTTP error: ${response.status}`);
    }
    const data = await response.json();
    if (data.status !== 'ok') {
      throw new Error(data.error || 'Apps Script returned an error.');
    }
    return data;
  }

  async function testConnection() {
    return postToAppsScript('ping');
  }

  async function pushQueue() {
    const db = PersonalOS.core.db;
    const queue = await db.getAll('SyncQueue');
    const pending = queue.filter((q) => q.status === 'pending');
    if (pending.length === 0) {
      return { pushed: 0, conflicts: 0 };
    }

    const latestMap = new Map();
    for (const item of pending) {
      latestMap.set(`${item.storeName}:${item.entityId}`, item);
    }

    const mutations = [];
    for (const item of latestMap.values()) {
      const record = await db.getById(item.storeName, item.entityId, true);
      if (record) {
        mutations.push({
          queueId: item.id,
          storeName: item.storeName,
          record
        });
      }
    }

    const res = await postToAppsScript('push', { mutations });

    const conflictKeySet = new Set(
      (res.conflicts || []).map((c) => `${c.storeName}:${c.id}`)
    );

    for (const conflict of res.conflicts || []) {
      const qItem = latestMap.get(`${conflict.storeName}:${conflict.id}`);
      if (qItem) {
        await db.update('SyncQueue', qItem.id, {
          status: 'conflict',
          remoteRecord: conflict.remoteRecord
        }, { silent: true });
      }
    }

    for (const item of pending) {
      const key = `${item.storeName}:${item.entityId}`;
      if (!conflictKeySet.has(key)) {
        await db.update('SyncQueue', item.id, { status: 'synced' }, { silent: true });
      }
    }

    return {
      pushed: (res.applied || []).length,
      conflicts: (res.conflicts || []).length
    };
  }

  async function pullRemote() {
    const db = PersonalOS.core.db;
    const cfg = getConfig();
    const res = await postToAppsScript('pull', { since: cfg.lastSyncAt || null });

    let merged = 0;
    let conflicts = 0;

    for (const [storeName, records] of Object.entries(res.stores || {})) {
      for (const remoteRec of records) {
        const localRec = await db.getById(storeName, remoteRec.id, true);
        const recResult = reconcileRecords(localRec, remoteRec);
        if (recResult.decision === 'take_remote') {
          await db.putSyncedRecord(storeName, remoteRec);
          merged++;
        } else if (recResult.decision === 'conflict') {
          await db.create('SyncQueue', {
            operation: 'pull_conflict',
            storeName,
            entityId: remoteRec.id,
            entityVersion: localRec.version,
            status: 'conflict',
            remoteRecord: remoteRec
          }, { silent: true });
          conflicts++;
        }
      }
    }

    if (res.serverTime) {
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.SYNC_LAST_AT, res.serverTime);
    }

    if (merged > 0 && PersonalOS.core.events) {
      PersonalOS.core.events.emit('db:change', { action: 'syncPull', storeName: '*', merged });
    }

    return { merged, conflicts };
  }

  async function resolveConflict(queueId, choice) {
    const db = PersonalOS.core.db;
    const qItem = await db.getById('SyncQueue', queueId, true);
    if (!qItem) return;

    if (choice === 'remote' && qItem.remoteRecord) {
      await db.putSyncedRecord(qItem.storeName, qItem.remoteRecord);
      await db.update('SyncQueue', queueId, { status: 'resolved_remote' }, { silent: true });
    } else if (choice === 'local') {
      const localRec = await db.getById(qItem.storeName, qItem.entityId, true);
      if (localRec) {
        const cfg = getConfig();
        if (validateEndpointUrl(cfg.endpointUrl) && getActiveToken()) {
          await postToAppsScript('push', {
            mutations: [{ storeName: qItem.storeName, record: localRec, force: true }]
          });
        }
      }
      await db.update('SyncQueue', queueId, { status: 'resolved_local' }, { silent: true });
    }

    if (PersonalOS.core.events) {
      PersonalOS.core.events.emit('db:change', { action: 'conflictResolved', storeName: qItem.storeName });
    }
  }

  async function syncNow() {
    if (PersonalOS.core.events) {
      PersonalOS.core.events.emit('sync:status', { state: 'syncing' });
    }
    try {
      const pushRes = await pushQueue();
      const pullRes = await pullRemote();
      const totalConflicts = pushRes.conflicts + pullRes.conflicts;
      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('sync:status', {
          state: totalConflicts > 0 ? 'conflict' : 'synced',
          pushed: pushRes.pushed,
          merged: pullRes.merged,
          conflicts: totalConflicts
        });
      }
      return { pushed: pushRes.pushed, merged: pullRes.merged, conflicts: totalConflicts };
    } catch (err) {
      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('sync:status', { state: 'error', message: err.message });
      }
      throw err;
    }
  }

  PersonalOS.services.sync = {
    validateEndpointUrl,
    getConfig,
    saveConfig,
    clearSessionToken,
    reconcileRecords,
    testConnection,
    pushQueue,
    pullRemote,
    resolveConflict,
    syncNow
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.services.sync;
  }
})(typeof window !== 'undefined' ? window : globalThis);