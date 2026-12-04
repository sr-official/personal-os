/* Personal OS — Lightweight Pub/Sub Event Bus */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.core = PersonalOS.core || {};

  class EventBus {
    constructor() {
      this.listeners = new Map();
    }

    on(event, handler) {
      if (!this.listeners.has(event)) {
        this.listeners.set(event, new Set());
      }
      this.listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    off(event, handler) {
      if (this.listeners.has(event)) {
        this.listeners.get(event).delete(handler);
      }
    }

    emit(event, payload) {
      if (!this.listeners.has(event)) return;
      for (const handler of this.listeners.get(event)) {
        try {
          handler(payload);
        } catch (err) {
          console.error(`[EventBus] Error in "${event}" listener:`, err);
        }
      }
    }
  }

  PersonalOS.core.events = new EventBus();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { EventBus };
  }
})(typeof window !== 'undefined' ? window : globalThis);
