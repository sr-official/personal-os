/**
 * Personal OS — Google Apps Script Worksheet Schema (32 Worksheets)
 * Run setupWorkbook() once in Apps Script Editor to provision all sheets.
 */
var PERSONAL_OS_SHEETS = [
  // 20 Core Operational Worksheets
  'Users', 'Tasks', 'Projects', 'Milestones', 'Events', 'Goals', 'Ideas', 'Notes',
  'Learning', 'Contacts', 'Habits', 'HabitLogs', 'Transactions', 'Documents',
  'Reminders', 'Categories', 'ActivityLogs', 'SyncQueue', 'Settings', 'Automations',
  // 12 Dedicated English & IELTS Worksheets
  'EnglishVocabulary', 'EnglishGrammar', 'EnglishSpeaking', 'EnglishListening',
  'EnglishReading', 'EnglishWriting', 'EnglishStudySessions', 'EnglishAssessments',
  'EnglishPronunciation', 'IELTSPractice', 'IELTSMockTests', 'EnglishLearningGoals'
];

var STANDARD_HEADERS = [
  'id',
  'version',
  'createdAt',
  'updatedAt',
  'deleted',
  'deletedAt',
  'payloadJson'
];

function getSpreadsheet_() {
  var props = PropertiesService.getScriptProperties();
  var sheetId = props.getProperty('PERSONAL_OS_SPREADSHEET_ID');
  if (sheetId) {
    return SpreadsheetApp.openById(sheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function setupWorkbook() {
  var ss = getSpreadsheet_();
  var created = [];
  PERSONAL_OS_SHEETS.forEach(function (name) {
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
      created.push(name);
    }
    var firstRow = sheet.getRange(1, 1, 1, STANDARD_HEADERS.length).getValues()[0];
    if (firstRow[0] !== 'id') {
      sheet.getRange(1, 1, 1, STANDARD_HEADERS.length).setValues([STANDARD_HEADERS]);
      sheet.setFrozenRows(1);
    }
  });
  return {
    status: 'ok',
    totalWorksheets: PERSONAL_OS_SHEETS.length,
    newlyCreated: created
  };
}
