/* Personal OS — AI Assistant & Safe Automation UI Module (Milestone 6) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    history: [],
    proposals: []
  };

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const keys = PersonalOS.CONFIG.STORAGE_KEYS;
    const provider = PersonalOS.utils.storage.get(keys.AI_PROVIDER, 'local');
    const ollamaUrl = PersonalOS.utils.storage.get(keys.AI_OLLAMA_URL, '');
    const ollamaModel = PersonalOS.utils.storage.get(keys.AI_OLLAMA_MODEL, 'llama3.1');

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">AI Assistant &amp; Automation Framework</h1>
          <div class="module-meta">
            <span class="badge badge-primary">Provider: ${provider === 'ollama' ? 'Local Ollama' : 'Built-in Data Analyst'}</span>
            <span class="badge badge-success">Human-in-the-Loop Safety Enforced</span>
          </div>
        </div>
      </div>

      <div class="settings-grid">
        <!-- AI Assistant Panel -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Personal OS AI Assistant</h2>
              <p class="text-xs text-muted">Uses real IndexedDB data, separates Facts vs. Suggestions, never auto-modifies records.</p>
            </div>
          </div>
          <div class="card-body">
            <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:12px;">
              <button type="button" class="btn btn-secondary" data-ai-preset="Daily plan and workload prioritization">Daily Plan</button>
              <button type="button" class="btn btn-secondary" data-ai-preset="English vocabulary and speaking practice suggestions">English Coach</button>
              <button type="button" class="btn btn-secondary" data-ai-preset="IELTS preparation review and plan">IELTS Plan</button>
              <button type="button" class="btn btn-secondary" data-ai-preset="Project progress summary">Project Summary</button>
            </div>

            <form id="ai-prompt-form" style="display:flex; gap:8px; margin-bottom:16px;">
              <input class="form-input" id="ai-prompt-input" type="text" required placeholder="Ask about your workload, deadlines, English prep, or type 'find <keyword>'..." />
              <button type="submit" class="btn btn-primary">Ask</button>
            </form>

            <div id="ai-response-feed" style="display:flex; flex-direction:column; gap:12px; max-height:360px; overflow-y:auto;">
              ${
                state.history.length === 0
                  ? `<div class="empty-state"><p class="empty-state-desc">Select a quick prompt above or ask a question grounded in your stored Personal OS data.</p></div>`
                  : state.history
                      .map(
                        (item) => `
                        <div style="padding:12px; background:var(--bg-subtle); border:1px solid var(--border-subtle); border-radius:var(--radius-md);">
                          <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                            <strong class="text-xs">${esc(item.query)}</strong>
                            <span class="badge badge-neutral">${esc(item.provider)}</span>
                          </div>
                          <div class="text-xs" style="margin-bottom:6px;">
                            <strong style="color:var(--accent-primary);">Verified Facts:</strong>
                            <ul style="margin-top:4px; padding-left:16px; list-style:disc;">
                              ${item.facts.map((f) => `<li>${esc(f)}</li>`).join('')}
                            </ul>
                          </div>
                          <div class="text-xs">
                            <strong style="color:var(--status-english);">Suggestions:</strong>
                            <ul style="margin-top:4px; padding-left:16px; list-style:disc;">
                              ${item.suggestions.map((s) => `<li>${esc(s)}</li>`).join('')}
                            </ul>
                          </div>
                        </div>
                      `
                      )
                      .join('')
              }
            </div>
          </div>
        </div>

        <!-- Provider Config & Automation Framework -->
        <div style="display:flex; flex-direction:column; gap:20px;">
          <div class="card">
            <div class="card-header"><h2 class="card-title">AI Provider Settings (Ollama-Compatible)</h2></div>
            <div class="card-body">
              <form id="ai-config-form">
                <div class="form-group">
                  <label class="form-label" for="ai-prov-sel">Active Provider</label>
                  <select class="form-select" id="ai-prov-sel">
                    <option value="local" ${provider === 'local' ? 'selected' : ''}>Built-in Deterministic Local Analyst (Offline, Zero Setup)</option>
                    <option value="ollama" ${provider === 'ollama' ? 'selected' : ''}>Local Ollama Endpoint (Self-Hosted Optional)</option>
                  </select>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="ai-ollama-url">Ollama Base URL (Optional)</label>
                    <input class="form-input" id="ai-ollama-url" type="url" value="${esc(ollamaUrl)}" placeholder="https://your-ollama-host" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="ai-ollama-model">Model Name</label>
                    <input class="form-input" id="ai-ollama-model" type="text" value="${esc(ollamaModel)}" placeholder="llama3.1" />
                  </div>
                </div>
                <button type="submit" class="btn btn-secondary">Save AI Provider</button>
              </form>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Safe Automation Engine</h2>
                <p class="text-xs text-muted">Trigger &rarr; Conditions &rarr; Proposed Action &rarr; User Approval &rarr; Execution &rarr; Log</p>
              </div>
              <button type="button" class="btn btn-primary" id="btn-eval-auto">Evaluate Rules</button>
            </div>
            <div class="card-body">
              ${
                state.proposals.length === 0
                  ? `<p class="text-xs text-muted">Click <strong>Evaluate Rules</strong> to inspect conditions across overdue tasks, due vocabulary, IELTS cadence, and weekly snapshots. Nothing executes without your approval.</p>`
                  : `<div class="record-list" style="border:1px solid var(--border-subtle); border-radius:var(--radius-md);">
                       ${state.proposals
                         .map(
                           (p) => `
                           <div class="record-row">
                             <div class="record-main">
                               <div class="record-title">${esc(p.title)}</div>
                               <div class="record-sub">${esc(p.reason)}</div>
                             </div>
                             <div style="display:flex; gap:6px;">
                               <button type="button" class="btn btn-primary" data-auto-approve="${esc(p.proposalId)}">Approve</button>
                               <button type="button" class="btn btn-ghost" data-auto-dismiss="${esc(p.proposalId)}">Dismiss</button>
                             </div>
                           </div>
                         `
                         )
                         .join('')}
                     </div>`
              }
            </div>
          </div>
        </div>
      </div>
    `;

    const submitQuery = async (queryText) => {
      const cleaned = PersonalOS.utils.sanitizeText(queryText, 400);
      if (!cleaned) return;
      const result = await PersonalOS.ai.provider.ask(cleaned);
      state.history.unshift(Object.assign({ query: cleaned }, result));
      state.history = state.history.slice(0, 10);
      render(container);
    };

    container.querySelector('#ai-prompt-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = container.querySelector('#ai-prompt-input');
      await submitQuery(inp.value);
    });

    container.querySelectorAll('[data-ai-preset]').forEach((b) => {
      b.addEventListener('click', () => submitQuery(b.dataset.aiPreset));
    });

    container.querySelector('#ai-config-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PersonalOS.utils.storage.set(keys.AI_PROVIDER, container.querySelector('#ai-prov-sel').value);
      PersonalOS.utils.storage.set(keys.AI_OLLAMA_URL, container.querySelector('#ai-ollama-url').value.trim());
      PersonalOS.utils.storage.set(keys.AI_OLLAMA_MODEL, PersonalOS.utils.sanitizeText(container.querySelector('#ai-ollama-model').value, 80) || 'llama3.1');
      PersonalOS.components.toast.show('AI provider settings saved.', 'success');
      render(container);
    });

    container.querySelector('#btn-eval-auto').addEventListener('click', async () => {
      state.proposals = await PersonalOS.services.automation.evaluateRules();
      PersonalOS.components.toast.show(`Found ${state.proposals.length} proposed action(s) awaiting approval.`, 'info');
      render(container);
    });

    container.querySelectorAll('[data-auto-approve]').forEach((b) => {
      b.addEventListener('click', async () => {
        const idx = state.proposals.findIndex((p) => p.proposalId === b.dataset.autoApprove);
        if (idx === -1) return;
        const prop = state.proposals[idx];
        await PersonalOS.services.automation.approveAndExecute(prop);
        state.proposals.splice(idx, 1);
        PersonalOS.components.toast.show(`Executed & logged: ${prop.title}`, 'success');
        render(container);
      });
    });

    container.querySelectorAll('[data-auto-dismiss]').forEach((b) => {
      b.addEventListener('click', () => {
        state.proposals = state.proposals.filter((p) => p.proposalId !== b.dataset.autoDismiss);
        render(container);
      });
    });

    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.aiAssistant = { render };
})(typeof window !== 'undefined' ? window : globalThis);
