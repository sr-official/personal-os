/* Personal OS — Hash-Based SPA Router */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});

  class Router {
    constructor() {
      this.currentRoute = 'dashboard';
      this.handlers = new Map();
    }

    register(routeId, renderFn) {
      this.handlers.set(routeId, renderFn);
    }

    resolveRouteFromHash(hashStr) {
      const cleaned = String(hashStr || '').replace(/^#\/?/, '').trim().toLowerCase();
      if (!cleaned) return 'dashboard';
      const valid = PersonalOS.getNavItem(cleaned);
      return valid ? valid.id : 'dashboard';
    }

    navigate(routeId) {
      const target = PersonalOS.getNavItem(routeId) ? routeId : 'dashboard';
      if (typeof window !== 'undefined') {
        const nextHash = `#/${target}`;
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
          return;
        }
      }
      this.render(target);
    }

    async render(routeId) {
      this.currentRoute = routeId;
      const navItem = PersonalOS.getNavItem(routeId) || PersonalOS.getNavItem('dashboard');

      // Update active nav item
      document.querySelectorAll('.nav-item').forEach((btn) => {
        const isActive = btn.dataset.route === routeId;
        btn.classList.toggle('active', isActive);
        if (isActive) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });

      // Update header breadcrumb
      const crumbEl = document.getElementById('header-breadcrumb-title');
      if (crumbEl && navItem) {
        crumbEl.textContent = navItem.label;
      }

      // Close mobile drawer on navigate
      const shell = document.getElementById('app-shell');
      if (shell) shell.classList.remove('mobile-sidebar-open');

      const container = document.getElementById('main-content');
      if (!container) return;

      const handler = this.handlers.get(routeId);
      if (typeof handler === 'function') {
        await handler(container, navItem);
      } else if (PersonalOS.modules && PersonalOS.modules.moduleShell) {
        await PersonalOS.modules.moduleShell.render(container, navItem);
      }

      if (root.lucide && typeof root.lucide.createIcons === 'function') {
        root.lucide.createIcons();
      }
    }

    start() {
      if (typeof window === 'undefined') return;
      const handleHash = () => {
        const route = this.resolveRouteFromHash(window.location.hash);
        this.render(route);
      };
      window.addEventListener('hashchange', handleHash);
      handleHash();
    }
  }

  PersonalOS.router = new Router();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Router };
  }
})(typeof window !== 'undefined' ? window : globalThis);
