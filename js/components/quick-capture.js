/* Personal OS — Universal Quick Capture Component (Milestone 2: +Project Link & +Event Tab) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.components = PersonalOS.components || {};

  async function openQuickCapture(defaultType = 'task') {
    const esc = PersonalOS.utils.escapeHtml;
    const categories = PersonalOS.CONFIG.CATEGORIES;
    const priorities = PersonalOS.CONFIG.TASK_PRIORITIES;
    const eventTypes = PersonalOS.CONFIG.EVENT_TYPES;
    const todayIso = PersonalOS.utils.date.getISODateToday();
    const projects = await PersonalOS.core.db.getAll('Projects');

    const bodyHtml = `
      <div class="tab-bar" style="margin-bottom: 16px; flex-wrap:wrap;" id="qc-type-tabs">
        <button type="button" class="tab-btn ${defaultType === 'task' ? 'active' : ''}" data-qc-type="task">Task</button>
        <button type="button" class="tab-btn ${defaultType === 'event' ? 'active' : ''}" data-qc-type="event">Event</button>
        <button type="button" class="tab-btn ${defaultType === 'note' ? 'active' : ''}" data-qc-type="note">Note</button>
        <button type="button" class="tab-btn ${defaultType === 'idea' ? 'active' : ''}" data-qc-type="idea">Idea</button>
        <button type="button" class="tab-btn ${defaultType === 'vocab' ? 'active' : ''}" data-qc-type="vocab">English Word</button>
      </div>
      <form id="qc-form">
        <input type="hidden" id="qc-type" value="${esc(defaultType)}" />
        <div class="form-group">
          <label class="form-label" for="qc-title" id="qc-title-label">Title</label>
          <input class="form-input" id="qc-title" type="text" required placeholder="What needs to be captured?" autocomplete="off" />
        </div>
        <div class="form-row" id="qc-task-fields">
          <div class="form-group">
            <label class="form-label" for="qc-category">Category</label>
            <select class="form-select" id="qc-category">
              ${categories.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" id="qc-priority-wrap">
            <label class="form-label" for="qc-priority">Priority</label>
            <select class="form-select" id="qc-priority">
              ${priorities.map((p) => `<option value="${p}" ${p === 'Medium' ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" id="qc-event-type-wrap" style="display:none;">
            <label class="form-label" for="qc-event-type">Event Type</label>
            <select class="form-select" id="qc-event-type">
              ${eventTypes.map((et) => `<option value="${et}">${et}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row" id="qc-date-project-row">
          <div class="form-group">
            <label class="form-label" for="qc-due" id="qc-date-label">Due Date (Asia/Dhaka)</label>
            <input class="form-input" id="qc-due" type="date" value="${todayIso}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="qc-project">Project (Optional)</label>
            <select class="form-select" id="qc-project">
              <option value="">— None —</option>
              ${projects.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group" id="qc-vocab-meaning-group" style="display: none;">
          <label class="form-label" for="qc-meaning">Meaning &amp; Bengali Meaning</label>
          <input class="form-input" id="qc-meaning" type="text" placeholder="e.g., Clear and persuasive — সুস্পষ্ট ও প্রাঞ্জল" />
        </div>
        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label" for="qc-notes" id="qc-notes-label">Details / Notes</label>
          <textarea class="form-textarea" id="qc-notes" placeholder="Optional context, example sentence, or next step..."></textarea>
        </div>
      </form>
    `;

    const footerHtml = `
      <button type="button" class="btn btn-secondary" id="qc-cancel">Cancel</button>
      <button type="submit" form="qc-form" class="btn btn-primary" id="qc-submit">Save to Personal OS</button>
    `;

    PersonalOS.components.modal.open({
      title: 'Universal Quick Capture',
      bodyHtml,
      footerHtml,
      onMount: (el, close) => {
        const typeInput = el.querySelector('#qc-type');
        const titleInput = el.querySelector('#qc-title');
        const titleLabel = el.querySelector('#qc-title-label');
        const notesLabel = el.querySelector('#qc-notes-label');
        const taskFields = el.querySelector('#qc-task-fields');
        const priorityWrap = el.querySelector('#qc-priority-wrap');
        const eventTypeWrap = el.querySelector('#qc-event-type-wrap');
        const dateProjectRow = el.querySelector('#qc-date-project-row');
        const dateLabel = el.querySelector('#qc-date-label');
        const vocabGroup = el.querySelector('#qc-vocab-meaning-group');

        const syncFormFields = (type) => {
          typeInput.value = type;
          el.querySelectorAll('[data-qc-type]').forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.qcType === type);
          });
          if (type === 'task') {
            titleLabel.textContent = 'Task Title';
            titleInput.placeholder = 'e.g., Prepare PBC Foundation Training agenda';
            notesLabel.textContent = 'Task Notes';
            dateLabel.textContent = 'Due Date (Asia/Dhaka)';
            taskFields.style.display = 'grid';
            priorityWrap.style.display = 'flex';
            eventTypeWrap.style.display = 'none';
            dateProjectRow.style.display = 'grid';
            vocabGroup.style.display = 'none';
          } else if (type === 'event') {
            titleLabel.textContent = 'Event / Session Title';
            titleInput.placeholder = 'e.g., IELTS Speaking Practice or Club Meeting';
            notesLabel.textContent = 'Agenda / Notes';
            dateLabel.textContent = 'Event Date (Asia/Dhaka)';
            taskFields.style.display = 'grid';
            priorityWrap.style.display = 'none';
            eventTypeWrap.style.display = 'flex';
            dateProjectRow.style.display = 'grid';
            vocabGroup.style.display = 'none';
          } else if (type === 'note') {
            titleLabel.textContent = 'Note Title';
            titleInput.placeholder = 'e.g., HRM Lecture 07 — Performance Appraisal Notes';
            notesLabel.textContent = 'Note Content';
            taskFields.style.display = 'grid';
            priorityWrap.style.display = 'flex';
            eventTypeWrap.style.display = 'none';
            dateProjectRow.style.display = 'none';
            vocabGroup.style.display = 'none';
          } else if (type === 'idea') {
            titleLabel.textContent = 'Idea / Opportunity';
            titleInput.placeholder = 'e.g., Regional HR Case Study Workshop';
            notesLabel.textContent = 'Concept & Potential Next Step';
            taskFields.style.display = 'grid';
            priorityWrap.style.display = 'flex';
            eventTypeWrap.style.display = 'none';
            dateProjectRow.style.display = 'none';
            vocabGroup.style.display = 'none';
          } else {
            titleLabel.textContent = 'English Word / Phrase';
            titleInput.placeholder = 'e.g., Articulate';
            notesLabel.textContent = 'Example Sentence';
            taskFields.style.display = 'none';
            dateProjectRow.style.display = 'none';
            vocabGroup.style.display = 'flex';
          }
          titleInput.focus();
        };

        el.querySelectorAll('[data-qc-type]').forEach((btn) => {
          btn.addEventListener('click', () => syncFormFields(btn.dataset.qcType));
        });

        el.querySelector('#qc-cancel').addEventListener('click', close);

        el.querySelector('#qc-form').addEventListener('submit', async (e) => {
          e.preventDefault();
          const type = typeInput.value;
          const title = PersonalOS.utils.sanitizeText(titleInput.value, 240);
          const category = el.querySelector('#qc-category').value;
          const priority = el.querySelector('#qc-priority').value;
          const eventType = el.querySelector('#qc-event-type').value;
          const dueDate = el.querySelector('#qc-due').value || null;
          const projectId = el.querySelector('#qc-project').value || '';
          const meaning = PersonalOS.utils.sanitizeText(el.querySelector('#qc-meaning').value, 400);
          const notes = PersonalOS.utils.sanitizeText(el.querySelector('#qc-notes').value, 2000);

          if (!title) {
            PersonalOS.components.toast.show('Please enter a title before saving.', 'warning');
            return;
          }

          try {
            if (type === 'task') {
              await PersonalOS.core.db.create('Tasks', {
                title,
                category,
                priority,
                status: 'Not Started',
                startDate: todayIso,
                dueDate,
                projectId,
                recurrence: 'None',
                subtasks: [],
                tags: [],
                notes
              });
              PersonalOS.components.toast.show('Task saved to IndexedDB.', 'success');
            } else if (type === 'event') {
              await PersonalOS.core.db.create('Events', {
                title,
                eventType,
                category,
                startDate: dueDate || todayIso,
                startTime: '10:00',
                endTime: '11:00',
                recurrence: 'None',
                projectId,
                notes
              });
              PersonalOS.components.toast.show('Event scheduled in Calendar.', 'success');
            } else if (type === 'note') {
              await PersonalOS.core.db.create('Notes', {
                title,
                category,
                content: notes,
                tags: [category]
              });
              PersonalOS.components.toast.show('Note saved to Knowledge Base.', 'success');
            } else if (type === 'idea') {
              await PersonalOS.core.db.create('Ideas', {
                title,
                category,
                priority,
                status: 'Captured',
                description: notes
              });
              PersonalOS.components.toast.show('Idea saved to Future Opportunities.', 'success');
            } else {
              await PersonalOS.core.db.create('EnglishVocabulary', {
                word: title,
                meaning: meaning || 'Pending definition',
                example: notes,
                learningStatus: 'Learning',
                difficulty: 'Intermediate',
                dateLearned: todayIso
              });
              PersonalOS.components.toast.show('Vocabulary word added to English Centre.', 'success');
            }
            close();
          } catch (err) {
            PersonalOS.components.toast.show(`Save failed: ${err.message}`, 'danger');
          }
        });

        syncFormFields(defaultType);
      }
    });
  }

  PersonalOS.components.quickCapture = { open: openQuickCapture };
})(typeof window !== 'undefined' ? window : globalThis);
