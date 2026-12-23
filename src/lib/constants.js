// Subject identity colors: fixed order, validated for color-blind safety on the dark surface.
export const SUBJECTS = [
  { id: 'physics', label: 'Physics', short: 'Phy', color: 'var(--color-physics)' },
  { id: 'chemistry', label: 'Chemistry', short: 'Chem', color: 'var(--color-chemistry)' },
  { id: 'maths', label: 'Maths', short: 'Maths', color: 'var(--color-maths)' },
];
export const SUBJECT = Object.fromEntries(SUBJECTS.map((s) => [s.id, s]));

export const SESSION_TYPES = { lecture: 'Lecture', practice: 'Practice', revision: 'Revision', test: 'Test', other: 'Other' };

export const STAGES = [
  { id: 'classNotes', label: 'Class notes', short: 'Notes' },
  { id: 'sheet', label: 'Practice', short: 'Practice', counts: true },
  { id: 'pyq', label: 'PYQ', short: 'PYQ', counts: true },
  { id: 'shortNotes', label: 'Short notes', short: 'Short' },
];

export const STAGE_STATUS = [
  { id: 'todo', label: 'Not started' },
  { id: 'doing', label: 'In progress' },
  { id: 'done', label: 'Done' },
];

export const BRANCH_LABEL = { physical: 'Physical', inorganic: 'Inorganic', organic: 'Organic' };

export const PRACTICE_TYPES = [
  { id: 'dpp', label: 'DPP' },
  { id: 'homework', label: 'Homework' },
  { id: 'module', label: 'Module' },
  { id: 'sheet', label: 'Sheet' },
  { id: 'pyq', label: 'PYQ' },
  { id: 'revision', label: 'Revision' },
  { id: 'shortNotes', label: 'Short notes' },
  { id: 'other', label: 'Other' },
];

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
