/* Personal OS — Human-in-the-Loop Automation Framework (Milestone 6)
 * Pipeline: Trigger -> Conditions -> Proposed Action -> User Approval -> Execution -> Activity Log
 */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.services = PersonalOS.services || {};

  const BUILTIN_RULES = [
    {
      id: 'rule-overdue-tasks',
      name: 'Overdue Task Triage Reminder',
      trigger: 'Manual / Daily Check',
      description: 'Detects open overdue tasks and proposes creating a high-priority triage reminder.',
      enabled: true
    },
    {
      id: 'rule-vocab-revision',
      name: 'Schedule Due English Vocabulary Revision',
      trigger: 'Daily English Check',
      description: 'Checks if EnglishVocabulary words are due today and proposes a 15-min revision task.',
      enabled: true
    },
    {
      id: 'rule-ielts-cadence',
      name: 'IELTS Practice Consistency Reminder',
      trigger: '3-Day Cadence Check',
      description: 'Proposes scheduling an IELTS practice block when no drill was logged in the last 3 days.',
      enabled: true
    },
    {
      id: 'rule-weekly-summary',
      name: 'Generate Weekly Progress Note',
      trigger: 'Weekly Review',
      description: 'Compiles real stored task, project, goal, and English counts into a Knowledge Base note.',
      enabled: true
    }
  ];

  async function evaluateRules() {
    const db = PersonalOS.core.db;
    const today = PersonalOS.utils.date.getISODateToday();
    const [tasks, vocab, ieltsP, ieltsM, projects, goals] = await Promise.all([
      db.getAll('Tasks'),
      db.getAll('EnglishVocabulary'),
      db.getAll('IELTSPractice'),
      db.getAll('IELTSMockTests'),
      db.getAll('Projects'),
      db.getAll('Goals')
    ]);

    const proposals = [];

    // Rule 1: Overdue Tasks
    const overdue = tasks.filter(
      (t) => t.status !== 'Completed' && t.status !== 'Cancelled' && PersonalOS.utils.date.isOverdue(t.dueDate)
    );
    if (overdue.length > 0) {
      proposals.push({
        proposalId: PersonalOS.utils.uuid(),
        ruleId: 'rule-overdue-tasks',
        title: `Create triage reminder for ${overdue.length} overdue task(s)`,
        reason: `Condition met: ${overdue.length} open task(s) are past their due date.`,
        actionType: 'create_reminder',
        payload: {
          title: `Review ${overdue.length} overdue task(s) in Command Center`,
          remindAt: today,
          remindTime: '18:00',
          category: 'Personal',
          priority: 'High',
          status: 'Active',
          notes: overdue.slice(0, 5).map((t) => `- ${t.title}`).join('\n')
        }
      });
    }

    // Rule 2: Due Vocab Revision
    const dueVocab = vocab.filter((v) => !v.reviewDate || v.reviewDate <= today);
    if (dueVocab.length > 0) {
      proposals.push({
        proposalId: PersonalOS.utils.uuid(),
        ruleId: 'rule-vocab-revision',
        title: `Schedule English Vocabulary SRS revision (${dueVocab.length} word(s) due)`,
        reason: `Condition met: ${dueVocab.length} vocabulary record(s) have reviewDate <= ${today}.`,
        actionType: 'create_task',
        payload: {
          title: `Revise ${dueVocab.length} due English vocabulary word(s) in SRS`,
          category: 'English & IELTS',
          priority: 'Medium',
          status: 'Not Started',
          startDate: today,
          dueDate: today,
          recurrence: 'None',
          tags: ['automation', 'english-srs'],
          subtasks: [],
          notes: 'Proposed by Personal OS Automation Engine.'
        }
      });
    }

    // Rule 3: IELTS Cadence
    const cutoff3 = new Date();
    cutoff3.setDate(cutoff3.getDate() - 3);
    const cutoff3Iso = cutoff3.toISOString().slice(0, 10);
    const recentIelts = [...ieltsP, ...ieltsM].filter((x) => x.date && x.date >= cutoff3Iso);
    if (recentIelts.length === 0) {
      proposals.push({
        proposalId: PersonalOS.utils.uuid(),
        ruleId: 'rule-ielts-cadence',
        title: 'Schedule 30-minute IELTS practice session',
        reason: 'Condition met: No IELTS practice or mock test logged in the past 3 days.',
        actionType: 'create_event',
        payload: {
          title: 'IELTS Focused Practice Block',
          eventType: 'English Practice',
          category: 'English & IELTS',
          startDate: today,
          startTime: '20:30',
          endTime: '21:00',
          recurrence: 'None',
          notes: 'Proposed by Personal OS Automation Engine.'
        }
      });
    }

    // Rule 4: Weekly Progress Note
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    proposals.push({
      proposalId: PersonalOS.utils.uuid(),
      ruleId: 'rule-weekly-summary',
      title: `Save Weekly Snapshot Note (${today})`,
      reason: 'Always available for explicit user approval to archive current real metrics.',
      actionType: 'create_note',
      payload: {
        title: `Personal OS Weekly Snapshot — ${today}`,
        category: 'Personal reflections',
        tags: ['weekly-report', 'automation'],
        content: [
          `Snapshot Date: ${today} (Asia/Dhaka)`,
          `Tasks: ${completed} completed / ${tasks.length} total`,
          `Active Projects: ${projects.length}`,
          `Goals Tracked: ${goals.length}`,
          `English Vocabulary: ${vocab.length} words (${dueVocab.length} due for review)`,
          `IELTS Logs: ${ieltsP.length} drills, ${ieltsM.length} full mocks`
        ].join('\n')
      }
    });

    return proposals;
  }

  /**
   * Executes ONLY after explicit user approval, then logs to ActivityLogs.
   */
  async function approveAndExecute(proposal) {
    const db = PersonalOS.core.db;
    let created = null;
    if (proposal.actionType === 'create_reminder') {
      created = await db.create('Reminders', proposal.payload);
    } else if (proposal.actionType === 'create_task') {
      created = await db.create('Tasks', proposal.payload);
    } else if (proposal.actionType === 'create_event') {
      created = await db.create('Events', proposal.payload);
    } else if (proposal.actionType === 'create_note') {
      created = await db.create('Notes', proposal.payload);
    } else {
      throw new Error(`Unsupported automation action: ${proposal.actionType}`);
    }

    await db.create('ActivityLogs', {
      action: 'automation_approved',
      entityType: 'Automations',
      entityId: proposal.ruleId,
      summary: `Approved Automation: ${proposal.title}`
    }, { silent: true });

    return created;
  }

  PersonalOS.services.automation = {
    BUILTIN_RULES,
    evaluateRules,
    approveAndExecute
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.services.automation;
  }
})(typeof window !== 'undefined' ? window : globalThis);
