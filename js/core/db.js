/* Personal OS — IndexedDB Foundation with Metadata, Sync Upsert & JSON Restore (Milestone 5) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.core = PersonalOS.core || {};

  class DatabaseService {
    constructor() {
      this.db = null;
      this.mode = 'uninitialized'; // 'indexeddb' | 'memory'
      this.memoryStores = new Map();
      this.readyPromise = null;
    }

    async init() {
      if (this.readyPromise) return this.readyPromise;
      this.readyPromise = this._open();
      return this.readyPromise;
    }

    async _open() {
      const schema = PersonalOS.core.schema;
      const cfg = PersonalOS.CONFIG || { DB_NAME: 'PersonalOS_DB', DB_VERSION: 1 };

      for (const storeDef of schema.ALL_STORES) {
        if (!this.memoryStores.has(storeDef.name)) {
          this.memoryStores.set(storeDef.name, new Map());
        }
      }

      if (typeof indexedDB === 'undefined') {
        this.mode = 'memory';
        return { mode: this.mode, storeCount: schema.ALL_STORES.length };
      }

      return new Promise((resolve) => {
        let settled = false;
        const finishMemory = () => {
          if (settled) return;
          settled = true;
          this.mode = 'memory';
          resolve({ mode: this.mode, storeCount: schema.ALL_STORES.length });
        };

        const timer = setTimeout(finishMemory, 700);

        try {
          const request = indexedDB.open(cfg.DB_NAME, cfg.DB_VERSION);

          request.onupgradeneeded = (event) => {
            const db = event.target.result;
            for (const storeDef of schema.ALL_STORES) {
              let store;
              if (!db.objectStoreNames.contains(storeDef.name)) {
                store = db.createObjectStore(storeDef.name, { keyPath: 'id' });
              } else {
                store = event.target.transaction.objectStore(storeDef.name);
              }
              for (const idx of storeDef.indexes || []) {
                if (!store.indexNames.contains(idx)) {
                  store.createIndex(idx, idx, { unique: false });
                }
              }
            }
          };

          request.onsuccess = (event) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            this.db = event.target.result;
            this.mode = 'indexeddb';
            resolve({ mode: this.mode, storeCount: this.db.objectStoreNames.length });
          };

          request.onerror = () => {
            clearTimeout(timer);
            finishMemory();
          };

          request.onblocked = () => {
            clearTimeout(timer);
            finishMemory();
          };
        } catch (_) {
          clearTimeout(timer);
          finishMemory();
        }
      });
    }

    _assertStore(storeName) {
      const valid = PersonalOS.core.schema.STORE_NAMES.includes(storeName);
      if (!valid) {
        throw new Error(`Unknown store: ${storeName}`);
      }
    }

    _buildMetadata(data, existing = null) {
      const now = new Date().toISOString();
      const uuidFn = PersonalOS.utils && PersonalOS.utils.uuid
        ? PersonalOS.utils.uuid
        : () => `${Date.now()}-${Math.random().toString(16).slice(2)}`;

      if (!existing) {
        return Object.assign({}, data, {
          id: data.id || uuidFn(),
          createdAt: data.createdAt || now,
          updatedAt: now,
          version: typeof data.version === 'number' ? data.version : 1,
          deleted: Boolean(data.deleted),
          deletedAt: data.deletedAt || null,
          syncStatus: data.syncStatus || 'local'
        });
      }

      return Object.assign({}, existing, data, {
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: now,
        version: (existing.version || 1) + 1,
        syncStatus: data.syncStatus || 'pending'
      });
    }

    async _putRaw(storeName, record) {
      if (this.mode === 'memory') {
        this.memoryStores.get(storeName).set(record.id, Object.assign({}, record));
        return record;
      }
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        const req = store.put(record);
        req.onsuccess = () => resolve(record);
        req.onerror = () => reject(req.error);
      });
    }

    async _getRaw(storeName, id) {
      if (this.mode === 'memory') {
        const found = this.memoryStores.get(storeName).get(id);
        return found ? Object.assign({}, found) : null;
      }
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    }

    async _getAllRaw(storeName) {
      if (this.mode === 'memory') {
        return Array.from(this.memoryStores.get(storeName).values()).map((r) => Object.assign({}, r));
      }
      return new Promise((resolve, reject) => {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    }

    async create(storeName, data, options = {}) {
      await this.init();
      this._assertStore(storeName);
      const record = this._buildMetadata(data, null);
      await this._putRaw(storeName, record);

      if (!options.silent && storeName !== 'ActivityLogs' && storeName !== 'SyncQueue') {
        await this._logActivity('created', storeName, record);
        await this._enqueueSync('create', storeName, record);
      }

      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('db:change', { action: 'create', storeName, record });
      }
      return record;
    }

    async getById(storeName, id, includeDeleted = false) {
      await this.init();
      this._assertStore(storeName);
      const record = await this._getRaw(storeName, id);
      if (!record) return null;
      if (!includeDeleted && record.deleted) return null;
      return record;
    }

    async getAll(storeName, { includeDeleted = false } = {}) {
      await this.init();
      this._assertStore(storeName);
      const rows = await this._getAllRaw(storeName);
      const filtered = includeDeleted ? rows : rows.filter((r) => !r.deleted);
      return filtered.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    }

    async update(storeName, id, patch, options = {}) {
      await this.init();
      this._assertStore(storeName);
      const existing = await this._getRaw(storeName, id);
      if (!existing) {
        throw new Error(`Record ${id} not found in ${storeName}`);
      }
      const updated = this._buildMetadata(patch, existing);
      await this._putRaw(storeName, updated);

      if (!options.silent && storeName !== 'ActivityLogs' && storeName !== 'SyncQueue') {
        await this._logActivity('updated', storeName, updated);
        await this._enqueueSync('update', storeName, updated);
      }

      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('db:change', { action: 'update', storeName, record: updated });
      }
      return updated;
    }

    async softDelete(storeName, id, options = {}) {
      await this.init();
      this._assertStore(storeName);
      const existing = await this._getRaw(storeName, id);
      if (!existing) return null;
      const deletedRecord = this._buildMetadata(
        { deleted: true, deletedAt: new Date().toISOString() },
        existing
      );
      await this._putRaw(storeName, deletedRecord);

      if (!options.silent && storeName !== 'ActivityLogs' && storeName !== 'SyncQueue') {
        await this._logActivity('deleted', storeName, deletedRecord);
        await this._enqueueSync('delete', storeName, deletedRecord);
      }

      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('db:change', { action: 'delete', storeName, record: deletedRecord });
      }
      return deletedRecord;
    }

    /**
     * Silent upsert used by Cloud Sync Pull & Backup Restore without re-enqueueing sync.
     */
    async putSyncedRecord(storeName, record) {
      await this.init();
      this._assertStore(storeName);
      if (!record || !record.id) {
        throw new Error(`Synced record for ${storeName} requires a valid id.`);
      }
      const normalized = Object.assign({}, record, {
        version: Number(record.version || 1),
        deleted: Boolean(record.deleted),
        syncStatus: 'synced'
      });
      await this._putRaw(storeName, normalized);
      return normalized;
    }

    async count(storeName) {
      const items = await this.getAll(storeName);
      return items.length;
    }

    async getStoreCounts() {
      await this.init();
      const counts = {};
      for (const name of PersonalOS.core.schema.STORE_NAMES) {
        counts[name] = await this.count(name);
      }
      return counts;
    }

    async exportAll() {
      await this.init();
      const dump = {
        exportedAt: new Date().toISOString(),
        appVersion: PersonalOS.CONFIG ? PersonalOS.CONFIG.VERSION : '5.0.0-m5',
        storageMode: this.mode,
        stores: {}
      };
      for (const name of PersonalOS.core.schema.STORE_NAMES) {
        dump.stores[name] = await this.getAll(name, { includeDeleted: true });
      }
      return dump;
    }

    /**
     * Restore a validated JSON backup dump in 'merge' or 'replace' mode.
     */
    async importAll(dump, { mode = 'merge' } = {}) {
      await this.init();
      if (!dump || typeof dump !== 'object' || !dump.stores || typeof dump.stores !== 'object') {
        throw new Error('Invalid backup format: missing "stores" object.');
      }

      if (mode === 'replace') {
        await this.clearAll();
      }

      let importedCount = 0;
      let skippedCount = 0;

      for (const storeName of PersonalOS.core.schema.STORE_NAMES) {
        const incomingRows = dump.stores[storeName];
        if (!Array.isArray(incomingRows)) continue;

        for (const rec of incomingRows) {
          if (!rec || typeof rec !== 'object' || !rec.id) {
            skippedCount++;
            continue;
          }
          if (mode === 'merge') {
            const existing = await this._getRaw(storeName, rec.id);
            if (existing && (existing.version || 1) > (rec.version || 1)) {
              skippedCount++;
              continue;
            }
          }
          await this._putRaw(storeName, rec);
          importedCount++;
        }
      }

      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('db:change', { action: 'importAll', storeName: '*', importedCount });
      }
      return { importedCount, skippedCount, mode };
    }

    async clearAll() {
      await this.init();
      for (const name of PersonalOS.core.schema.STORE_NAMES) {
        if (this.mode === 'memory') {
          this.memoryStores.get(name).clear();
        } else {
          await new Promise((resolve, reject) => {
            const tx = this.db.transaction(name, 'readwrite');
            const req = tx.objectStore(name).clear();
            req.onsuccess = () => resolve();
            req.onerror = () => reject(req.error);
          });
        }
      }
      if (PersonalOS.core.events) {
        PersonalOS.core.events.emit('db:change', { action: 'clearAll', storeName: '*' });
      }
    }

    async _logActivity(action, storeName, record) {
      const label = record.title || record.name || record.word || record.skillName || record.id;
      const entry = this._buildMetadata({
        action,
        entityType: storeName,
        entityId: record.id,
        summary: `${action.charAt(0).toUpperCase() + action.slice(1)} ${storeName.replace(/s$/, '')}: ${label}`
      });
      await this._putRaw('ActivityLogs', entry);
    }

    async _enqueueSync(operation, storeName, record) {
      const item = this._buildMetadata({
        operation,
        storeName,
        entityId: record.id,
        entityVersion: record.version,
        status: 'pending'
      });
      await this._putRaw('SyncQueue', item);
    }
  }

  PersonalOS.core.db = new DatabaseService();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DatabaseService };
  }
})(typeof window !== 'undefined' ? window : globalThis);
