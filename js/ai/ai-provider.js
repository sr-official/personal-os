/* Personal OS — Provider-Independent AI Assistant Engine (Built-In Analyst + Optional Ollama) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.ai = PersonalOS.ai || {};

  async function buildGroundedSnapshot() {
    const db = PersonalOS.core.db;
    const today = PersonalOS.utils.date.getISODateToday();
    const [tasks, projects, goals, events, vocab, grammar, speaking, writing, ieltsP, ieltsM, notes] =
      await Promise.all([
        db.getAll('Tasks'),
        db.getAll('Projects'),
        db.getAll('Goals'),
        db.getAll('Events'),
        db.getAll('EnglishVocabulary'),
        db.getAll('EnglishGrammar'),
        db.getAll('EnglishSpeaking'),
        db.getAll('EnglishWriting'),
        db.getAll('IELTSPractice'),
        db.getAll('IELTSMockTests'),
        db.getAll('Notes')
      ]);

    const openTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled');
    const overdueTasks = openTasks.filter((t) => PersonalOS.utils.date.isOverdue(t.dueDate));
    const dueTodayTasks = openTasks.filter((t) => t.dueDate === today);
    const dueVocab = vocab.filter((v) => !v.reviewDate || v.reviewDate <= today);

    return {
      today,
      tasks,
      openTasks,
      overdueTasks,
      dueTodayTasks,
      projects,
      goals,
      events,
      vocab,
      dueVocab,
      grammar,
      speaking,
      writing,
      ieltsP,
      ieltsM,
      notes
    };
  }

  /**
   * Built-in deterministic provider: strictly separates Facts (from IndexedDB) from Suggestions.
   */
  async function runLocalAnalyst(query) {
    const snap = await buildGroundedSnapshot();
    const q = String(query || '').trim().toLowerCase();

    const facts = [];
    const suggestions = [];

    if (q.includes('english') || q.includes('vocab') || q.includes('grammar') || q.includes('speaking') || q.includes('writing')) {
      facts.push(`Vocabulary library: ${snap.vocab.length} word(s) stored; ${snap.dueVocab.length} due for spaced-repetition review today (${snap.today}).`);
      facts.push(`Grammar topics logged: ${snap.grammar.length}. Speaking sessions: ${snap.speaking.length}. Writing submissions: ${snap.writing.length}.`);
      suggestions.push(
        snap.dueVocab.length > 0
          ? `Start with SRS Flashcards to clear your ${snap.dueVocab.length} due word(s).`
          : 'Add 5 academic/HRM vocabulary words with Bengali meanings and collocations today.'
      );
      suggestions.push('Speaking prompt suggestion: "Explain a leadership initiative you led at university and one measurable lesson you learned (2 minutes)."');
      suggestions.push('Writing prompt suggestion (IELTS Task 2 style): "Some argue soft skills matter more than technical qualifications for early-career managers. Discuss both views and give your opinion."');
    } else if (q.includes('ielts')) {
      const latest = snap.ieltsM[0];
      facts.push(`IELTS records: ${snap.ieltsP.length} module practice drill(s) and ${snap.ieltsM.length} full mock test(s).`);
      if (latest) {
        facts.push(`Latest recorded mock (${latest.date}, ${latest.assessmentSource}): Overall ${latest.overallBand.toFixed(1)} (L:${latest.listening}, R:${latest.reading}, W:${latest.writing}, S:${latest.speaking}).`);
      }
      suggestions.push('Prioritize the lowest-scoring band from your mock history and schedule a 45-minute timed drill in Calendar.');
      suggestions.push('Note: Personal OS never treats AI feedback as an official IELTS band score.');
    } else if (q.includes('project')) {
      facts.push(`Total projects: ${snap.projects.length} (${snap.projects.filter((p) => p.status === 'Active').length} active).`);
      snap.projects.slice(0, 5).forEach((p) => {
        const linked = snap.tasks.filter((t) => t.projectId === p.id).length;
        facts.push(`Project "${p.name}" (${p.status}, ${p.category}): ${linked} linked task(s).`);
      });
      suggestions.push('Review projects without a target completion date or open milestones and link next actions.');
    } else if (q.includes('search:') || q.includes('find ')) {
      const term = q.replace(/^search:\s*/i, '').replace(/^find\s+/i, '').trim();
      const matchedTasks = snap.tasks.filter((t) => `${t.title} ${t.notes || ''}`.toLowerCase().includes(term));
      const matchedNotes = snap.notes.filter((n) => `${n.title} ${n.content || ''}`.toLowerCase().includes(term));
      const matchedVocab = snap.vocab.filter((v) => `${v.word} ${v.meaning || ''}`.toLowerCase().includes(term));
      facts.push(`Search results for "${term}": ${matchedTasks.length} task(s), ${matchedNotes.length} note(s), ${matchedVocab.length} vocabulary word(s).`);
      matchedTasks.slice(0, 4).forEach((t) => facts.push(`Task: ${t.title} (${t.status}, ${t.priority})`));
      matchedNotes.slice(0, 4).forEach((n) => facts.push(`Note: ${n.title} (${n.category})`));
      suggestions.push('Use Ctrl/Cmd + K anytime to jump directly to matching modules or records.');
    } else {
      // Default: Daily Planning, Workload & Prioritization
      facts.push(`Date: ${snap.today} (Asia/Dhaka). Open tasks: ${snap.openTasks.length} (${snap.overdueTasks.length} overdue, ${snap.dueTodayTasks.length} due today).`);
      facts.push(`Active Projects: ${snap.projects.length}. Active Goals: ${snap.goals.length}. Due English Vocab: ${snap.dueVocab.length}.`);
      const topTasks = [...snap.openTasks]
        .sort((a, b) => ({ Critical: 0, High: 1, Medium: 2, Low: 3 }[a.priority] ?? 9) - ({ Critical: 0, High: 1, Medium: 2, Low: 3 }[b.priority] ?? 9))
        .slice(0, 3);
      if (topTasks.length > 0) {
        facts.push(`Top priority open tasks: ${topTasks.map((t) => `${t.title} [${t.priority}]`).join('; ')}.`);
      }
      if (snap.overdueTasks.length > 0) {
        suggestions.push(`Triage your ${snap.overdueTasks.length} overdue task(s) first — complete, reschedule, or break into subtasks.`);
      }
      suggestions.push('Protect one focused block today for English Language Development (Vocabulary SRS + Speaking/Writing).');
      suggestions.push('Use the Automation Engine below to approve any proposed reminders or study tasks safely.');
    }

    return {
      provider: 'Built-in Local Data Analyst (Offline)',
      facts,
      suggestions
    };
  }

  /**
   * Optional user-configured Ollama integration (only invoked if explicitly selected & URL provided).
   */
  async function runOllamaQuery(query, endpointUrl, modelName) {
    const snap = await buildGroundedSnapshot();
    const contextSummary = [
      `Date: ${snap.today} (Asia/Dhaka)`,
      `Open tasks: ${snap.openTasks.length}, Overdue: ${snap.overdueTasks.length}`,
      `Projects: ${snap.projects.length}, Goals: ${snap.goals.length}`,
      `English Vocab: ${snap.vocab.length} (${snap.dueVocab.length} due), IELTS Mocks: ${snap.ieltsM.length}`
    ].join(' | ');

    const cleanBase = String(endpointUrl || '').replace(/\/+$/, '');
    const res = await fetch(`${cleanBase}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName || 'llama3.1',
        stream: false,
        prompt: `You are Personal OS Assistant. Separate Verified Facts from Suggestions. Never claim to modify records.\nContext: ${contextSummary}\nUser request: ${query}`
      })
    });
    if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
    const data = await res.json();
    return {
      provider: `Ollama (${modelName || 'llama3.1'})`,
      facts: [contextSummary],
      suggestions: [String(data.response || 'No response returned from Ollama.')]
    };
  }

  async function ask(query) {
    const keys = PersonalOS.CONFIG.STORAGE_KEYS;
    const provider = PersonalOS.utils.storage.get(keys.AI_PROVIDER, 'local');
    const ollamaUrl = PersonalOS.utils.storage.get(keys.AI_OLLAMA_URL, '');
    const ollamaModel = PersonalOS.utils.storage.get(keys.AI_OLLAMA_MODEL, 'llama3.1');

    if (provider === 'ollama' && PersonalOS.utils.isValidUrl(ollamaUrl)) {
      try {
        return await runOllamaQuery(query, ollamaUrl, ollamaModel);
      } catch (err) {
        const fallback = await runLocalAnalyst(query);
        fallback.suggestions.unshift(`Ollama unreachable (${err.message}); fell back to Built-in Local Data Analyst.`);
        return fallback;
      }
    }
    return runLocalAnalyst(query);
  }

  PersonalOS.ai.provider = { ask, runLocalAnalyst, buildGroundedSnapshot };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.ai.provider;
  }
})(typeof window !== 'undefined' ? window : globalThis);
