/* Personal OS — Database Schema (All 32 Core & English/IELTS Stores) */
(function (root) {
  'use strict';

  const PersonalOS = (root.PersonalOS = root.PersonalOS || {});
  PersonalOS.core = PersonalOS.core || {};

  const CORE_STORES = [
    { name: 'Users', indexes: ['email', 'updatedAt'] },
    { name: 'Tasks', indexes: ['status', 'priority', 'dueDate', 'projectId', 'category', 'updatedAt'] },
    { name: 'Projects', indexes: ['status', 'priority', 'category', 'targetDate', 'updatedAt'] },
    { name: 'Milestones', indexes: ['projectId', 'status', 'dueDate', 'updatedAt'] },
    { name: 'Events', indexes: ['startDate', 'category', 'projectId', 'updatedAt'] },
    { name: 'Goals', indexes: ['horizon', 'category', 'status', 'targetDate', 'updatedAt'] },
    { name: 'Ideas', indexes: ['status', 'category', 'updatedAt'] },
    { name: 'Notes', indexes: ['category', 'updatedAt'] },
    { name: 'Learning', indexes: ['category', 'status', 'updatedAt'] },
    { name: 'Contacts', indexes: ['relationship', 'organization', 'followUpDate', 'updatedAt'] },
    { name: 'Habits', indexes: ['category', 'active', 'updatedAt'] },
    { name: 'HabitLogs', indexes: ['habitId', 'date', 'updatedAt'] },
    { name: 'Transactions', indexes: ['type', 'category', 'date', 'updatedAt'] },
    { name: 'Documents', indexes: ['category', 'updatedAt'] },
    { name: 'Reminders', indexes: ['remindAt', 'status', 'updatedAt'] },
    { name: 'Categories', indexes: ['type', 'name'] },
    { name: 'ActivityLogs', indexes: ['entityType', 'entityId', 'createdAt'] },
    { name: 'SyncQueue', indexes: ['status', 'storeName', 'createdAt'] },
    { name: 'Settings', indexes: ['key'] },
    { name: 'Automations', indexes: ['enabled', 'trigger', 'updatedAt'] }
  ];

  const ENGLISH_STORES = [
    { name: 'EnglishVocabulary', indexes: ['word', 'learningStatus', 'reviewDate', 'difficulty', 'updatedAt'] },
    { name: 'EnglishGrammar', indexes: ['level', 'status', 'revisionDate', 'updatedAt'] },
    { name: 'EnglishSpeaking', indexes: ['category', 'date', 'updatedAt'] },
    { name: 'EnglishListening', indexes: ['difficulty', 'date', 'updatedAt'] },
    { name: 'EnglishReading', indexes: ['difficulty', 'date', 'updatedAt'] },
    { name: 'EnglishWriting', indexes: ['category', 'date', 'updatedAt'] },
    { name: 'EnglishStudySessions', indexes: ['skill', 'date', 'updatedAt'] },
    { name: 'EnglishAssessments', indexes: ['assessmentType', 'date', 'updatedAt'] },
    { name: 'EnglishPronunciation', indexes: ['word', 'reviewDate', 'updatedAt'] },
    { name: 'IELTSPractice', indexes: ['module', 'testType', 'date', 'updatedAt'] },
    { name: 'IELTSMockTests', indexes: ['testType', 'date', 'updatedAt'] },
    { name: 'EnglishLearningGoals', indexes: ['status', 'targetDate', 'updatedAt'] }
  ];

  const ALL_STORES = [...CORE_STORES, ...ENGLISH_STORES];

  PersonalOS.core.schema = Object.freeze({
    CORE_STORES,
    ENGLISH_STORES,
    ALL_STORES,
    STORE_NAMES: ALL_STORES.map((s) => s.name)
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = PersonalOS.core.schema;
  }
})(typeof window !== 'undefined' ? window : globalThis);
