/* Personal OS — Personal Finance Module (Default Currency: BDT — Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  function computeFinanceSummary(transactions) {
    let income = 0;
    let expenses = 0;
    let savings = 0;
    for (const tx of transactions) {
      const amt = Number(tx.amount || 0);
      if (tx.type === 'Income') income += amt;
      else if (tx.type === 'Savings') savings += amt;
      else expenses += amt;
    }
    return {
      income,
      expenses,
      savings,
      balance: income - expenses - savings
    };
  }

  function openTxModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const tx = existing || {
      title: '',
      type: 'Expense',
      category: PersonalOS.CONFIG.FINANCE_CATEGORIES[3],
      amount: '',
      date: today,
      notes: ''
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Transaction' : 'Log Personal Transaction (BDT)',
      maxWidth: '500px',
      bodyHtml: `
        <form id="tx-form">
          <div class="form-group"><label class="form-label" for="tx-title">Description</label><input class="form-input" id="tx-title" type="text" required value="${esc(tx.title)}" placeholder="e.g., IELTS Cambridge Book or Monthly Allowance" /></div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tx-type">Type</label>
              <select class="form-select" id="tx-type">
                ${['Income', 'Expense', 'Savings'].map((t) => `<option value="${t}" ${tx.type === t ? 'selected' : ''}>${t}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="tx-amt">Amount (BDT ৳)</label>
              <input class="form-input" id="tx-amt" type="number" step="1" min="0" required value="${esc(tx.amount)}" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="tx-cat">Category</label>
              <select class="form-select" id="tx-cat">
                ${PersonalOS.CONFIG.FINANCE_CATEGORIES.map((c) => `<option value="${esc(c)}" ${tx.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group"><label class="form-label" for="tx-date">Date</label><input class="form-input" id="tx-date" type="date" required value="${esc(tx.date || today)}" /></div>
          </div>
          <div class="form-group" style="margin-bottom:0;"><label class="form-label" for="tx-notes">Notes</label><input class="form-input" id="tx-notes" type="text" value="${esc(tx.notes || '')}" placeholder="Personal transaction only (kept separate from org event budgets)" /></div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="tx-cancel">Cancel</button>
        <button type="submit" form="tx-form" class="btn btn-primary">${existing ? 'Update' : 'Save Transaction'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#tx-cancel').addEventListener('click', close);
        el.querySelector('#tx-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const payload = {
            title: PersonalOS.utils.sanitizeText(el.querySelector('#tx-title').value, 180),
            type: el.querySelector('#tx-type').value,
            category: el.querySelector('#tx-cat').value,
            amount: Math.max(0, Number(el.querySelector('#tx-amt').value || 0)),
            currency: 'BDT',
            date: el.querySelector('#tx-date').value,
            notes: PersonalOS.utils.sanitizeText(el.querySelector('#tx-notes').value, 500)
          };
          if (existing) await PersonalOS.core.db.update('Transactions', existing.id, payload);
          else await PersonalOS.core.db.create('Transactions', payload);
          PersonalOS.components.toast.show('Personal transaction saved.', 'success');
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const txs = await PersonalOS.core.db.getAll('Transactions');
    const summary = computeFinanceSummary(txs);
    const budget = Number(PersonalOS.utils.storage.get(PersonalOS.CONFIG.STORAGE_KEYS.FINANCE_BUDGET, '15000')) || 0;
    const budgetPct = budget > 0 ? Math.min(100, Math.round((summary.expenses / budget) * 100)) : 0;

    container.innerHTML = `
      <div class="module-header">
        <div>
          <h1 class="page-title">Personal Finance (BDT)</h1>
          <div class="module-meta">
            <span class="badge badge-neutral">Currency: BDT (৳)</span>
            <span class="badge badge-success">Separate from organizational event budgets</span>
          </div>
        </div>
        <button type="button" class="btn btn-primary" id="btn-new-tx"><i data-lucide="plus"></i><span>Log Transaction</span></button>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-top"><span>Total Income</span></div><div class="kpi-number">৳${summary.income.toLocaleString()}</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Total Expenses</span></div><div class="kpi-number">৳${summary.expenses.toLocaleString()}</div><div class="kpi-meta">${budgetPct}% of ৳${budget.toLocaleString()} budget</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Total Savings</span></div><div class="kpi-number">৳${summary.savings.toLocaleString()}</div></div>
        <div class="kpi-card"><div class="kpi-top"><span>Net Personal Balance</span></div><div class="kpi-number">৳${summary.balance.toLocaleString()}</div></div>
      </div>

      <div class="card" style="margin-bottom:20px;">
        <div class="card-header"><h2 class="card-title">Monthly Budget Target (BDT)</h2></div>
        <div class="card-body">
          <form id="budget-form" style="display:flex; gap:10px; align-items:center; flex-wrap:wrap; margin-bottom:10px;">
            <input class="form-input" id="fin-budget-inp" type="number" min="0" value="${budget}" style="width:180px;" />
            <button type="submit" class="btn btn-secondary">Update Monthly Budget</button>
          </form>
          <div class="progress-track"><div class="progress-fill" style="width:${budgetPct}%; background:${budgetPct > 90 ? 'var(--status-danger)' : 'var(--accent-primary)'};"></div></div>
        </div>
      </div>

      ${
        txs.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-icon"><i data-lucide="wallet"></i></div><div class="empty-state-title">No personal transactions logged</div><p class="empty-state-desc">Track your income, expenses, savings, and event-related personal costs in BDT.</p></div></div>`
          : `<div class="card"><div class="record-list">
               ${txs.map((t) => `
                 <div class="record-row">
                   <div class="record-main">
                     <div class="record-title">${esc(t.title)} <span class="badge ${t.type === 'Income' ? 'badge-success' : t.type === 'Savings' ? 'badge-primary' : 'badge-warning'}">${esc(t.type)}</span></div>
                     <div class="record-sub">${esc(t.category)} • ${esc(t.date)}</div>
                   </div>
                   <div style="display:flex; gap:8px; align-items:center;">
                     <strong class="text-mono">৳${Number(t.amount || 0).toLocaleString()}</strong>
                     <button type="button" class="btn-icon" data-tx-del="${esc(t.id)}"><i data-lucide="trash-2"></i></button>
                   </div>
                 </div>
               `).join('')}
             </div></div>`
      }
    `;

    container.querySelector('#btn-new-tx').addEventListener('click', () => openTxModal(null));
    container.querySelector('#budget-form').addEventListener('submit', (e) => {
      e.preventDefault();
      PersonalOS.utils.storage.set(PersonalOS.CONFIG.STORAGE_KEYS.FINANCE_BUDGET, container.querySelector('#fin-budget-inp').value);
      PersonalOS.components.toast.show('Monthly BDT budget updated.', 'success');
      render(container);
    });
    container.querySelectorAll('[data-tx-del]').forEach((b) => {
      b.addEventListener('click', async () => PersonalOS.core.db.softDelete('Transactions', b.dataset.txDel));
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.finance = { render, openTxModal, computeFinanceSummary };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.finance;
  }
})(typeof window !== 'undefined' ? window : globalThis);
