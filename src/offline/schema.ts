export const OFFLINE_DB_NAME = 'edunova_offline.db';

export const SCHEMA_STATEMENTS: string[] = [
  `PRAGMA journal_mode = WAL;`,
  `PRAGMA foreign_keys = ON;`,

  `CREATE TABLE IF NOT EXISTS subjects (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    semester INTEGER NOT NULL DEFAULT 1,
    credit REAL DEFAULT 0,
    departmentId TEXT,
    instituteId TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_subjects_semester ON subjects (semester, deletedAt);`,
  `CREATE INDEX IF NOT EXISTS idx_subjects_dept ON subjects (departmentId, semester, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY NOT NULL,
    userId TEXT,
    rollNo TEXT NOT NULL,
    registrationNo TEXT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    avatarUrl TEXT,
    semester INTEGER NOT NULL DEFAULT 1,
    shift TEXT NOT NULL DEFAULT 'FIRST_SHIFT',
    session TEXT,
    departmentId TEXT,
    instituteId TEXT,
    status TEXT DEFAULT 'ACTIVE',
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_students_sem_shift ON students (semester, shift, deletedAt);`,
  `CREATE INDEX IF NOT EXISTS idx_students_userId ON students (userId);`,

  `CREATE TABLE IF NOT EXISTS attendance_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    subjectId TEXT NOT NULL,
    teacherId TEXT,
    semester INTEGER NOT NULL DEFAULT 1,
    shift TEXT NOT NULL DEFAULT 'FIRST_SHIFT',
    type TEXT NOT NULL DEFAULT 'THEORY',
    date TEXT NOT NULL,
    remarks TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_att_sessions_subj_sem ON attendance_sessions (subjectId, semester, date, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS attendance_records (
    id TEXT PRIMARY KEY NOT NULL,
    sessionId TEXT NOT NULL,
    studentId TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PRESENT',
    remarks TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_att_records_session ON attendance_records (sessionId, deletedAt);`,
  `CREATE INDEX IF NOT EXISTS idx_att_records_student ON attendance_records (studentId, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS exams (
    id TEXT PRIMARY KEY NOT NULL,
    subjectId TEXT NOT NULL,
    name TEXT NOT NULL,
    examType TEXT NOT NULL DEFAULT 'CLASS_TEST',
    semester INTEGER NOT NULL DEFAULT 1,
    shift TEXT NOT NULL DEFAULT 'FIRST_SHIFT',
    session TEXT,
    totalMarks REAL NOT NULL DEFAULT 100,
    passMarks REAL NOT NULL DEFAULT 40,
    status TEXT NOT NULL DEFAULT 'DRAFT',
    publishedAt TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_exams_sem_subj ON exams (semester, subjectId, status, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS student_marks (
    id TEXT PRIMARY KEY NOT NULL,
    examId TEXT NOT NULL,
    studentId TEXT NOT NULL,
    obtainedMarks REAL NOT NULL DEFAULT 0,
    grade TEXT,
    gradePoint REAL,
    percentage REAL,
    isPassed INTEGER DEFAULT 1,
    remarks TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_marks_exam ON student_marks (examId, deletedAt);`,
  `CREATE INDEX IF NOT EXISTS idx_marks_student ON student_marks (studentId, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS sync_metadata (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT
  );`,

  `CREATE TABLE IF NOT EXISTS outbox (
    clientMutationId TEXT PRIMARY KEY NOT NULL,
    action TEXT NOT NULL,
    payload TEXT NOT NULL,
    clientTimestamp TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'PENDING',
    error TEXT,
    retryCount INTEGER NOT NULL DEFAULT 0,
    createdAt INTEGER NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_outbox_status_created ON outbox (status, createdAt);`,

  `CREATE TABLE IF NOT EXISTS diary_entries (
    id TEXT PRIMARY KEY NOT NULL,
    subjectId TEXT,
    subjectName TEXT,
    subjectCode TEXT,
    semester INTEGER,
    shift TEXT,
    departmentId TEXT,
    teacherId TEXT,
    date TEXT,
    topicsTaught TEXT,
    hasExam INTEGER DEFAULT 0,
    examDate TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_diary_sem_date ON diary_entries (semester, date, deletedAt);`,
  `CREATE INDEX IF NOT EXISTS idx_diary_exam ON diary_entries (hasExam, examDate, deletedAt);`,

  `CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY NOT NULL,
    recipientUserId TEXT,
    type TEXT,
    title TEXT,
    message TEXT,
    isRead INTEGER DEFAULT 0,
    readAt TEXT,
    createdAt TEXT,
    rawJson TEXT NOT NULL
  );`,
  `CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications (isRead, createdAt);`,

  `CREATE TABLE IF NOT EXISTS probidhans (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT,
    version INTEGER,
    isActive INTEGER DEFAULT 1,
    semesterWeightsJson TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS student_results (
    id TEXT PRIMARY KEY NOT NULL,
    studentId TEXT,
    departmentId TEXT,
    probidhanId TEXT,
    semester INTEGER,
    gpa REAL,
    isReferred INTEGER DEFAULT 0,
    updatedAt TEXT,
    rawJson TEXT NOT NULL,
    UNIQUE(studentId, semester)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_student_results_student ON student_results (studentId, semester);`,

  `CREATE TABLE IF NOT EXISTS user_profile (
    id TEXT PRIMARY KEY NOT NULL,
    role TEXT,
    updatedAt TEXT,
    rawJson TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT,
    code TEXT,
    instituteId TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,

  `CREATE TABLE IF NOT EXISTS institutes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT,
    code TEXT,
    updatedAt TEXT,
    deletedAt TEXT,
    rawJson TEXT NOT NULL
  );`,
];

export const ALL_DATA_TABLES = [
  'subjects',
  'students',
  'attendance_sessions',
  'attendance_records',
  'exams',
  'student_marks',
  'diary_entries',
  'notifications',
  'probidhans',
  'student_results',
  'user_profile',
  'departments',
  'institutes',
  'sync_metadata',
  'outbox',
] as const;
