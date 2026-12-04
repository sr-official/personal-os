/* Personal OS — Application Configuration & Module Registry (v1.0.0 Complete) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});

  PersonalOS.CONFIG = Object.freeze({
    APP_NAME: 'Personal OS',
    TAGLINE: 'One Dashboard. Complete Control.',
    VERSION: '1.0.0',
    MILESTONE: 6,
    DB_NAME: 'PersonalOS_DB',
    DB_VERSION: 1,
    DEFAULT_TIMEZONE: 'Asia/Dhaka',
    DEFAULT_CURRENCY: 'BDT',
    DEFAULT_USER_NAME: 'Saydur',
    DEFAULT_USER_ROLE: 'BBA (HRM) • Club President • Project Coordinator',
    STORAGE_KEYS: {
      THEME: 'personal_os_theme',
      SIDEBAR_COLLAPSED: 'personal_os_sidebar_collapsed',
      PROFILE_NAME: 'personal_os_profile_name',
      TIMEZONE: 'personal_os_timezone',
      CURRENCY: 'personal_os_currency',
      ENGLISH_LEVEL: 'personal_os_english_level',
      ENGLISH_TARGET: 'personal_os_english_target',
      ENGLISH_ROADMAP: 'personal_os_english_roadmap',
      ENGLISH_PLANNER: 'personal_os_english_planner',
      IELTS_TARGET_BAND: 'personal_os_ielts_target',
      IELTS_EXAM_DATE: 'personal_os_ielts_exam_date',
      FINANCE_BUDGET: 'personal_os_monthly_budget_bdt',
      SYNC_ENDPOINT_URL: 'personal_os_sync_endpoint_url',
      SYNC_LAST_AT: 'personal_os_sync_last_at',
      AI_PROVIDER: 'personal_os_ai_provider',
      AI_OLLAMA_URL: 'personal_os_ai_ollama_url',
      AI_OLLAMA_MODEL: 'personal_os_ai_ollama_model'
    },
    TASK_STATUSES: ['Not Started', 'In Progress', 'Completed', 'On Hold', 'Cancelled'],
    TASK_PRIORITIES: ['Critical', 'High', 'Medium', 'Low'],
    PROJECT_STATUSES: ['Planning', 'Active', 'On Hold', 'Completed', 'Archived'],
    RECURRENCE_OPTIONS: ['None', 'Daily', 'Weekly', 'Monthly'],
    EVENT_TYPES: ['Meeting', 'Event', 'Deadline', 'Study Session', 'English Practice', 'Personal'],
    GOAL_HORIZONS: ['Daily', 'Weekly', 'Monthly', 'Annual', 'Long-Term'],
    GOAL_DOMAINS: ['Academic', 'Career', 'English Language', 'IELTS', 'Leadership & Org', 'Personal Development'],
    GOAL_STATUSES: ['Not Started', 'In Progress', 'Achieved', 'Paused'],
    GOAL_REVIEW_SCHEDULES: ['Daily', 'Weekly', 'Bi-Weekly', 'Monthly', 'Quarterly'],
    IDEA_STATUSES: ['Captured', 'Exploring', 'Planned', 'Promoted', 'Archived'],
    REMINDER_STATUSES: ['Active', 'Completed', 'Snoozed', 'Dismissed'],
    SPEAKING_CATEGORIES: [
      'Everyday conversation',
      'Personal introduction',
      'University life',
      'Leadership',
      'Business and management',
      'Professional communication',
      'Opinion and discussion',
      'Presentation practice',
      'Interview preparation',
      'IELTS Speaking Part 1',
      'IELTS Speaking Part 2',
      'IELTS Speaking Part 3'
    ],
    WRITING_CATEGORIES: [
      'Sentence writing',
      'Paragraph writing',
      'Essay writing',
      'Descriptive writing',
      'Argumentative writing',
      'Academic writing',
      'Email writing',
      'Formal letters',
      'Reports',
      'Professional communication',
      'IELTS Writing Task 1',
      'IELTS Writing Task 2'
    ],
    IELTS_MODULES: [
      'Listening',
      'Reading',
      'Writing Task 1',
      'Writing Task 2',
      'Speaking Part 1',
      'Speaking Part 2',
      'Speaking Part 3'
    ],
    SKILL_AREAS: [
      'Human Resource Management',
      'Recruitment',
      'HR Operations',
      'Labour Law',
      'Compliance',
      'Excel',
      'Data Analysis',
      'Power BI',
      'Research Methodology',
      'Public Speaking',
      'Leadership',
      'Project Management',
      'Presentation Skills'
    ],
    NOTE_CATEGORIES: [
      'Academic notes',
      'Meeting notes',
      'Research ideas',
      'English grammar notes',
      'Vocabulary notes',
      'Leadership lessons',
      'Business ideas',
      'Professional resources',
      'Personal reflections'
    ],
    FINANCE_CATEGORIES: [
      'Allowance / Stipend',
      'Freelance / Part-Time',
      'Tuition & Books',
      'Food & Dining',
      'Transport',
      'Mobile & Internet',
      'Event Personal Expense',
      'Savings Transfer',
      'Other'
    ],
    DOCUMENT_CATEGORIES: [
      'CVs',
      'Certificates',
      'Proposals',
      'Reports',
      'Presentations',
      'Research Papers',
      'Academic Documents',
      'English Writing Samples',
      'IELTS Resources',
      'Important URLs'
    ],
    CATEGORIES: [
      'University & HRM',
      'PCIU Business Club (PBC)',
      'Project Disha',
      'English & IELTS',
      'Career & HR Prep',
      'Personal'
    ]
  });

  PersonalOS.NAV_GROUPS = [
    {
      id: 'core',
      label: 'Core',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', milestone: 1, store: null, desc: 'Unified command center and live overview.' },
        { id: 'tasks', label: 'Tasks', icon: 'check-square', milestone: 2, store: 'Tasks', desc: 'Universal task management with list, Kanban, and calendar views.' },
        { id: 'projects', label: 'Projects', icon: 'folder-kanban', milestone: 2, store: 'Projects', desc: 'Multi-project tracking, milestones, and deliverables.' },
        { id: 'calendar', label: 'Calendar', icon: 'calendar', milestone: 2, store: 'Events', desc: 'Daily, weekly, monthly, and yearly planning in Asia/Dhaka.' }
      ]
    },
    {
      id: 'strategy',
      label: 'Vision & Knowledge',
      items: [
        { id: 'goals', label: 'Goals & Vision', icon: 'target', milestone: 3, store: 'Goals', desc: 'Daily to long-term academic, career, English, IELTS, and personal goals.' },
        { id: 'ideas', label: 'Ideas & Future', icon: 'lightbulb', milestone: 3, store: 'Ideas', desc: 'Future opportunities convertible into tasks, calendar activities, and projects.' },
        { id: 'learning', label: 'Learning & Skills', icon: 'graduation-cap', milestone: 4, store: 'Learning', desc: 'HRM, Excel, Power BI, Labour Law, Research, and Leadership skills.' },
        { id: 'notes', label: 'Notes & Knowledge', icon: 'file-text', milestone: 4, store: 'Notes', desc: 'Academic, meeting, leadership, and English study notes.' }
      ]
    },
    {
      id: 'english',
      label: 'English & IELTS',
      items: [
        { id: 'english', label: 'English Centre', icon: 'languages', milestone: 4, store: 'EnglishVocabulary', desc: 'Dedicated English Language Development Centre (Roadmap, Vocab, Grammar, 4 Skills).' },
        { id: 'ielts', label: 'IELTS Prep', icon: 'award', milestone: 4, store: 'IELTSPractice', desc: 'IELTS Academic & General Training practice and mock test history.' }
      ]
    },
    {
      id: 'operations',
      label: 'Life & Operations',
      items: [
        { id: 'events', label: 'Events', icon: 'calendar-range', milestone: 4, store: 'Events', desc: 'Organizational event management, budgets, speakers, and timelines.' },
        { id: 'contacts', label: 'Contacts CRM', icon: 'users', milestone: 4, store: 'Contacts', desc: 'Networking CRM, follow-ups, and collaboration tracking.' },
        { id: 'habits', label: 'Habits & Routine', icon: 'repeat', milestone: 4, store: 'Habits', desc: 'Daily consistency for study, English, reading, sleep, and exercise.' },
        { id: 'finance', label: 'Personal Finance', icon: 'wallet', milestone: 4, store: 'Transactions', desc: 'Personal income, expenses, savings, and monthly BDT budget.' },
        { id: 'documents', label: 'Document Library', icon: 'archive', milestone: 4, store: 'Documents', desc: 'CVs, certificates, proposals, reports, and English writing samples.' }
      ]
    },
    {
      id: 'intelligence',
      label: 'Intelligence & System',
      items: [
        { id: 'analytics', label: 'Analytics', icon: 'bar-chart-3', milestone: 6, store: null, desc: 'Real-data productivity, English, IELTS, habit, and finance reports.' },
        { id: 'ai', label: 'AI & Automations', icon: 'sparkles', milestone: 6, store: 'Automations', desc: 'Provider-independent AI assistant (Ollama-ready) & safe human-in-the-loop automations.' },
        { id: 'settings', label: 'Settings & Data', icon: 'settings', milestone: 1, store: 'Settings', desc: 'Profile, theme, cloud sync, backup/restore, and IndexedDB diagnostics.' }
      ]
    }
  ];

  PersonalOS.getAllNavItems = function () {
    return PersonalOS.NAV_GROUPS.flatMap((group) => group.items);
  };

  PersonalOS.getNavItem = function (id) {
    return PersonalOS.getAllNavItems().find((item) => item.id === id) || null;
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
