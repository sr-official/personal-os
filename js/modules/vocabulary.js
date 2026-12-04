/* Personal OS — English Vocabulary & Spaced Repetition (SRS) Module (Milestone 4) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.modules = PersonalOS.modules || {};

  const state = {
    mode: 'library', // 'library' | 'flashcards'
    search: '',
    status: 'All',
    onlyFav: false,
    revealed: false
  };

  /**
   * Configurable SM-2 inspired spaced repetition update.
   * rating: 'again' | 'hard' | 'good' | 'easy'
   */
  function computeNextReview(record, rating, todayIso) {
    let ease = Number(record.easeFactor || 2.5);
    let interval = Number(record.intervalDays || 0);
    let reps = Number(record.repetitions || 0);
    let correct = Number(record.correctCount || 0);
    let total = Number(record.reviewCount || 0) + 1;

    if (rating === 'again') {
      reps = 0;
      interval = 1;
      ease = Math.max(1.3, ease - 0.2);
    } else if (rating === 'hard') {
      reps += 1;
      interval = Math.max(1, Math.round((interval || 1) * 1.2));
      ease = Math.max(1.3, ease - 0.15);
      correct += 1;
    } else if (rating === 'good') {
      reps += 1;
      interval = reps === 1 ? 1 : reps === 2 ? 4 : Math.round(interval * ease);
      correct += 1;
    } else {
      reps += 1;
      interval = reps === 1 ? 3 : Math.round((interval || 2) * ease * 1.3);
      ease = Math.min(3.0, ease + 0.15);
      correct += 1;
    }

    const base = new Date((todayIso || PersonalOS.utils.date.getISODateToday()) + 'T00:00:00');
    base.setDate(base.getDate() + interval);
    const nextDate = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
    const learningStatus = reps >= 4 && interval >= 14 ? 'Mastered' : reps >= 1 ? 'Reviewing' : 'Learning';

    return {
      easeFactor: Number(ease.toFixed(2)),
      intervalDays: interval,
      repetitions: reps,
      reviewCount: total,
      correctCount: correct,
      reviewDate: nextDate,
      learningStatus
    };
  }

  function openVocabModal(existing = null) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const v = existing || {
      word: '',
      pronunciation: '',
      phonetic: '',
      partOfSpeech: 'Verb',
      meaning: '',
      bengaliMeaning: '',
      example: '',
      synonyms: '',
      antonyms: '',
      collocations: '',
      difficulty: 'Intermediate',
      topicCategory: 'Academic',
      dateLearned: today,
      reviewDate: today,
      learningStatus: 'Learning',
      favorite: false
    };

    PersonalOS.components.modal.open({
      title: existing ? 'Edit Vocabulary Word' : 'Add Vocabulary Word',
      maxWidth: '600px',
      bodyHtml: `
        <form id="vocab-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-word">Word / Phrase</label>
              <input class="form-input" id="vf-word" type="text" required value="${esc(v.word)}" placeholder="e.g., Articulate" />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-pos">Part of Speech</label>
              <select class="form-select" id="vf-pos">
                ${['Noun', 'Verb', 'Adjective', 'Adverb', 'Phrasal Verb', 'Idiom', 'Collocation'].map((p) => `<option value="${p}" ${v.partOfSpeech === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-phonetic">Phonetic (IPA)</label>
              <input class="form-input" id="vf-phonetic" type="text" value="${esc(v.phonetic || '')}" placeholder="e.g., /ɑːˈtɪk.jʊ.lət/" />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-pron">Pronunciation Guide</label>
              <input class="form-input" id="vf-pron" type="text" value="${esc(v.pronunciation || '')}" placeholder="e.g., ar-TIK-yuh-lit" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-meaning">English Meaning</label>
              <input class="form-input" id="vf-meaning" type="text" required value="${esc(v.meaning || '')}" placeholder="Expressing ideas clearly and effectively" />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-bn">Bengali Meaning</label>
              <input class="form-input" id="vf-bn" type="text" value="${esc(v.bengaliMeaning || '')}" placeholder="সুস্পষ্টভাবে প্রকাশ করা" />
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="vf-example">Example Sentence</label>
            <input class="form-input" id="vf-example" type="text" value="${esc(v.example || '')}" placeholder="She articulated the HR policy proposal clearly during the board meeting." />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-syn">Synonyms</label>
              <input class="form-input" id="vf-syn" type="text" value="${esc(v.synonyms || '')}" placeholder="eloquent, lucid, coherent" />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-ant">Antonyms</label>
              <input class="form-input" id="vf-ant" type="text" value="${esc(v.antonyms || '')}" placeholder="inarticulate, unclear" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="vf-col">Collocations</label>
              <input class="form-input" id="vf-col" type="text" value="${esc(v.collocations || '')}" placeholder="articulate a vision, highly articulate" />
            </div>
            <div class="form-group">
              <label class="form-label" for="vf-diff">Difficulty</label>
              <select class="form-select" id="vf-diff">
                ${['Foundation', 'Intermediate', 'Advanced', 'Academic/IELTS'].map((d) => `<option value="${d}" ${v.difficulty === d ? 'selected' : ''}>${d}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="vf-topic">Topic Category</label>
              <input class="form-input" id="vf-topic" type="text" value="${esc(v.topicCategory || 'Academic')}" placeholder="HRM, Leadership, IELTS..." />
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label" for="vf-status">Learning Status</label>
              <select class="form-select" id="vf-status">
                ${['Learning', 'Reviewing', 'Mastered'].map((s) => `<option value="${s}" ${v.learningStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="vf-cancel">Cancel</button>
        <button type="submit" form="vocab-form" class="btn btn-primary">${existing ? 'Update Word' : 'Save Word'}</button>
      `,
      onMount: (el, close) => {
        el.querySelector('#vf-cancel').addEventListener('click', close);
        el.querySelector('#vocab-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const word = PersonalOS.utils.sanitizeText(el.querySelector('#vf-word').value, 120);
          if (!word) return;
          const payload = {
            word,
            partOfSpeech: el.querySelector('#vf-pos').value,
            phonetic: PersonalOS.utils.sanitizeText(el.querySelector('#vf-phonetic').value, 80),
            pronunciation: PersonalOS.utils.sanitizeText(el.querySelector('#vf-pron').value, 80),
            meaning: PersonalOS.utils.sanitizeText(el.querySelector('#vf-meaning').value, 400),
            bengaliMeaning: PersonalOS.utils.sanitizeText(el.querySelector('#vf-bn').value, 400),
            example: PersonalOS.utils.sanitizeText(el.querySelector('#vf-example').value, 500),
            synonyms: PersonalOS.utils.sanitizeText(el.querySelector('#vf-syn').value, 240),
            antonyms: PersonalOS.utils.sanitizeText(el.querySelector('#vf-ant').value, 240),
            collocations: PersonalOS.utils.sanitizeText(el.querySelector('#vf-col').value, 240),
            difficulty: el.querySelector('#vf-diff').value,
            topicCategory: PersonalOS.utils.sanitizeText(el.querySelector('#vf-topic').value, 80),
            learningStatus: el.querySelector('#vf-status').value,
            dateLearned: existing ? existing.dateLearned : today,
            reviewDate: existing ? existing.reviewDate : today,
            favorite: existing ? Boolean(existing.favorite) : false
          };
          if (existing) {
            await PersonalOS.core.db.update('EnglishVocabulary', existing.id, payload);
            PersonalOS.components.toast.show('Vocabulary updated.', 'success');
          } else {
            await PersonalOS.core.db.create('EnglishVocabulary', payload);
            PersonalOS.components.toast.show('Vocabulary added.', 'success');
          }
          close();
        });
      }
    });
  }

  async function render(container) {
    const esc = PersonalOS.utils.escapeHtml;
    const today = PersonalOS.utils.date.getISODateToday();
    const words = await PersonalOS.core.db.getAll('EnglishVocabulary');
    const dueWords = words.filter((w) => !w.reviewDate || w.reviewDate <= today);
    const mastered = words.filter((w) => w.learningStatus === 'Mastered').length;

    // Deterministic Word of the Day from user's own vocabulary
    const daySeed = Number(today.replace(/-/g, '')) || 1;
    const wotd = words.length > 0 ? words[daySeed % words.length] : null;

    if (state.mode === 'flashcards') {
      const card = dueWords[0] || words[0] || null;
      container.innerHTML = `
        <div class="filter-toolbar">
          <div class="tab-bar">
            <button type="button" class="tab-btn" data-vmode="library">Vocabulary Library (${words.length})</button>
            <button type="button" class="tab-btn active" data-vmode="flashcards">SRS Flashcards (${dueWords.length} due)</button>
          </div>
          <button type="button" class="btn btn-primary" id="btn-add-vocab">+ Add Word</button>
        </div>
        ${
          !card
            ? `<div class="card"><div class="empty-state"><p class="empty-state-desc">Add vocabulary words first to start spaced-repetition flashcard reviews.</p></div></div>`
            : `<div class="flashcard-box">
                 <div class="badge badge-english" style="margin-bottom:10px;">${dueWords.length > 0 ? `${dueWords.length} Due for Revision` : 'Practice Mode (All caught up)'}</div>
                 <div class="flashcard-word">${esc(card.word)}</div>
                 <div class="flashcard-phonetic">${esc(card.phonetic || card.pronunciation || '')} ${card.partOfSpeech ? `• ${esc(card.partOfSpeech)}` : ''}</div>
                 ${
                   !state.revealed
                     ? `<div style="margin-top:24px;"><button type="button" class="btn btn-primary" id="btn-reveal-card">Show Meaning &amp; Example</button></div>`
                     : `<div style="margin-top:18px; text-align:left; border-top:1px solid var(--border-subtle); padding-top:16px;">
                          <p><strong>Meaning:</strong> ${esc(card.meaning)}</p>
                          ${card.bengaliMeaning ? `<p style="margin-top:4px;"><strong>Bengali:</strong> ${esc(card.bengaliMeaning)}</p>` : ''}
                          ${card.example ? `<p class="text-secondary" style="margin-top:6px;"><em>"${esc(card.example)}"</em></p>` : ''}
                          ${card.collocations ? `<p class="text-xs text-muted" style="margin-top:6px;">Collocations: ${esc(card.collocations)}</p>` : ''}
                        </div>
                        <div style="display:flex; justify-content:center; gap:8px; margin-top:20px; flex-wrap:wrap;">
                          <button type="button" class="btn btn-danger" data-srs-rate="again">Again (1d)</button>
                          <button type="button" class="btn btn-secondary" data-srs-rate="hard">Hard</button>
                          <button type="button" class="btn btn-primary" data-srs-rate="good">Good</button>
                          <button type="button" class="btn btn-secondary" data-srs-rate="easy">Easy</button>
                        </div>`
                 }
               </div>`
        }
      `;

      container.querySelectorAll('[data-vmode]').forEach((b) => {
        b.addEventListener('click', () => { state.mode = b.dataset.vmode; state.revealed = false; render(container); });
      });
      container.querySelector('#btn-add-vocab').addEventListener('click', () => openVocabModal(null));
      container.querySelector('#btn-reveal-card')?.addEventListener('click', () => { state.revealed = true; render(container); });
      container.querySelectorAll('[data-srs-rate]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const next = computeNextReview(card, btn.dataset.srsRate, today);
          state.revealed = false;
          await PersonalOS.core.db.update('EnglishVocabulary', card.id, next);
          PersonalOS.components.toast.show(`Next review scheduled for ${next.reviewDate}.`, 'success');
        });
      });
      return;
    }

    const q = state.search.trim().toLowerCase();
    const filtered = words.filter((w) => {
      if (state.status !== 'All' && w.learningStatus !== state.status) return false;
      if (state.onlyFav && !w.favorite) return false;
      if (q && !`${w.word} ${w.meaning} ${w.bengaliMeaning || ''} ${w.topicCategory || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    container.innerHTML = `
      ${
        wotd
          ? `<div class="word-of-day-card">
               <div>
                 <div class="text-xs" style="color:var(--status-english); font-weight:600; text-transform:uppercase;">Word of the Day</div>
                 <div style="font-size:1.125rem; font-weight:700; margin-top:2px;">${esc(wotd.word)} <span class="text-xs text-mono text-muted">${esc(wotd.phonetic || '')}</span></div>
                 <div class="text-xs text-secondary" style="margin-top:2px;">${esc(wotd.meaning)}${wotd.bengaliMeaning ? ` — ${esc(wotd.bengaliMeaning)}` : ''}</div>
               </div>
               <span class="badge badge-english">${mastered}/${words.length} Mastered</span>
             </div>`
          : ''
      }

      <div class="filter-toolbar">
        <div class="tab-bar">
          <button type="button" class="tab-btn active" data-vmode="library">Vocabulary Library (${words.length})</button>
          <button type="button" class="tab-btn" data-vmode="flashcards">SRS Flashcards (${dueWords.length} due)</button>
        </div>
        <div class="filter-controls" style="justify-content:flex-end;">
          <input class="filter-input" id="v-search" type="text" placeholder="Search word, meaning, Bengali..." value="${esc(state.search)}" />
          <select class="filter-select" id="v-status">
            <option value="All">All Statuses</option>
            ${['Learning', 'Reviewing', 'Mastered'].map((s) => `<option value="${s}" ${state.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <button type="button" class="btn ${state.onlyFav ? 'btn-primary' : 'btn-secondary'}" id="v-fav-filter">Favourites</button>
          <button type="button" class="btn btn-primary" id="btn-add-vocab">+ Add Word</button>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="card"><div class="empty-state"><div class="empty-state-title">No vocabulary words found</div><p class="empty-state-desc">Build your personal English-Bengali vocabulary notebook with IPA phonetics, collocations, and spaced repetition.</p></div></div>`
          : `<div class="card">
               <div class="record-list">
                 ${filtered
                   .map(
                     (w) => `
                     <div class="record-row">
                       <div class="record-main">
                         <div class="record-title">
                           ${esc(w.word)}
                           <span class="text-xs text-mono text-muted">${esc(w.phonetic || '')}</span>
                           <span class="badge badge-neutral">${esc(w.partOfSpeech || 'Word')}</span>
                           <span class="badge ${w.learningStatus === 'Mastered' ? 'badge-success' : 'badge-english'}">${esc(w.learningStatus || 'Learning')}</span>
                         </div>
                         <div class="record-sub">${esc(w.meaning)}${w.bengaliMeaning ? ` • ${esc(w.bengaliMeaning)}` : ''} • Next review: ${esc(w.reviewDate || today)}</div>
                       </div>
                       <div style="display:flex; gap:4px; align-items:center;">
                         <button type="button" class="btn-icon" data-v-fav="${esc(w.id)}" title="Toggle Favourite">${w.favorite ? '★' : '☆'}</button>
                         <button type="button" class="btn-icon" data-v-edit="${esc(w.id)}" aria-label="Edit Word"><i data-lucide="pencil"></i></button>
                         <button type="button" class="btn-icon" data-v-del="${esc(w.id)}" aria-label="Delete Word"><i data-lucide="trash-2"></i></button>
                       </div>
                     </div>
                   `
                   )
                   .join('')}
               </div>
             </div>`
      }
    `;

    container.querySelectorAll('[data-vmode]').forEach((b) => {
      b.addEventListener('click', () => { state.mode = b.dataset.vmode; state.revealed = false; render(container); });
    });
    container.querySelector('#btn-add-vocab').addEventListener('click', () => openVocabModal(null));
    container.querySelector('#v-search').addEventListener('input', (e) => {
      state.search = e.target.value;
      render(container);
      const el = container.querySelector('#v-search');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
    container.querySelector('#v-status').addEventListener('change', (e) => { state.status = e.target.value; render(container); });
    container.querySelector('#v-fav-filter').addEventListener('click', () => { state.onlyFav = !state.onlyFav; render(container); });

    container.querySelectorAll('[data-v-fav]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const w = words.find((x) => x.id === btn.dataset.vFav);
        if (w) await PersonalOS.core.db.update('EnglishVocabulary', w.id, { favorite: !w.favorite });
      });
    });
    container.querySelectorAll('[data-v-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = words.find((x) => x.id === btn.dataset.vEdit);
        if (w) openVocabModal(w);
      });
    });
    container.querySelectorAll('[data-v-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const w = words.find((x) => x.id === btn.dataset.vDel);
        if (!w) return;
        PersonalOS.components.modal.confirm({
          title: 'Delete Word?',
          message: `Remove "${w.word}" from your vocabulary library?`,
          confirmLabel: 'Delete',
          danger: true,
          onConfirm: async () => PersonalOS.core.db.softDelete('EnglishVocabulary', w.id)
        });
      });
    });
    if (root.lucide) root.lucide.createIcons();
  }

  PersonalOS.modules.vocabulary = { render, openVocabModal, computeNextReview };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.modules.vocabulary;
  }
})(typeof window !== 'undefined' ? window : globalThis);
