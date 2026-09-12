import { db } from "@doable/data";

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  color: string;
  created_at: string;
}


// Default user ID for all operations
const DEFAULT_USER_ID = "default";

// Profile functions
export async function getProfile(userId: string) {
  const r = await db.query(
    "SELECT * FROM profiles WHERE id = $1 LIMIT 1",
    [userId]
  );
  return r.ok ? r.rows[0] : null;
}

export async function createProfile(id: string, email: string, name: string) {
  const r = await db.query(
    "INSERT INTO profiles (id, email, full_name) VALUES ($1, $2, $3) RETURNING *",
    [id, email, name]
  );
  return r.ok ? r.rows[0] : null;
}

// Subject functions
export async function getSubjects(userId: string = "default") {
  const r = await db.query(
    "SELECT * FROM subjects ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createSubject(userId: string, name: string, color: string) {
  const r = await db.query(
    "INSERT INTO subjects (user_id, name, color) VALUES ($1, $2, $3) RETURNING *",
    [userId, name, color]
  );
  return r.ok ? r.rows[0] : null;
}

export async function deleteSubject(subjectId: string) {
  const r = await db.query(
    "DELETE FROM subjects WHERE id = $1 RETURNING *",
    [subjectId]
  );
  return r.ok ? r.rows[0] : null;
}

// Lecture functions
export async function getLectures() {
  const r = await db.query(
    "SELECT * FROM lectures ORDER BY recorded_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createLecture(title: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO lectures (user_id, title, status, recorded_at) VALUES ($1, $2, 'pending', now()) RETURNING *",
    [userId, title]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateLectureStatus(lectureId: string, status: string, duration?: number) {
  if (duration) {
    const r = await db.query(
      "UPDATE lectures SET status = $1, duration_seconds = $2, updated_at = now() WHERE id = $3 RETURNING *",
      [status, duration, lectureId]
    );
    return r.ok ? r.rows[0] : null;
  }
  const r = await db.query(
    "UPDATE lectures SET status = $1, updated_at = now() WHERE id = $2 RETURNING *",
    [status, lectureId]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateLectureAudio(lectureId: string, audioUrl: string, duration: number) {
  const r = await db.query(
    "UPDATE lectures SET audio_url = $1, duration_seconds = $2, updated_at = now() WHERE id = $3 RETURNING *",
    [audioUrl, duration, lectureId]
  );
  return r.ok ? r.rows[0] : null;
}

// Topic functions
export async function getTopics() {
  const r = await db.query(
    "SELECT * FROM topics ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createTopic(name: string, subjectId?: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO topics (user_id, name, subject_id, understanding_level) VALUES ($1, $2, $3, 'not_started') RETURNING *",
    [userId, name, subjectId || null]
  );
  return r.ok ? r.rows[0] : null;
}

// Conversation functions
export async function getConversations() {
  const r = await db.query(
    "SELECT * FROM conversations ORDER BY last_message_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createConversation(title?: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO conversations (user_id, title, last_message_at) VALUES ($1, $2, now()) RETURNING *",
    [userId, title || "New Chat"]
  );
  return r.ok ? r.rows[0] : null;
}

// Message functions
export async function getMessages(conversationId: string) {
  const r = await db.query(
    "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC",
    [conversationId]
  );
  return r.ok ? r.rows : [];
}

export async function createMessage(conversationId: string, role: string, content: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO messages (user_id, conversation_id, role, content) VALUES ($1, $2, $3, $4) RETURNING *",
    [userId, conversationId, role, content]
  );
  return r.ok ? r.rows[0] : null;
}

// Coding Session functions
export async function getCodingSessions() {
  const r = await db.query(
    "SELECT * FROM coding_sessions ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createCodingSession(
  title: string,
  description: string,
  language: string,
  approach: string,
  difficulty: string,
  url?: string,
  platform: string = "other",
  userId: string = DEFAULT_USER_ID
) {
  const r = await db.query(
    "INSERT INTO coding_sessions (user_id, problem_title, problem_description, language, user_approach, difficulty, problem_url, platform) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *",
    [userId, title, description, language, approach, difficulty, url || null, platform]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateCodingSolution(sessionId: string, code: string, complexity: string) {
  const r = await db.query(
    "UPDATE coding_sessions SET solution_code = $1, time_complexity = $2, updated_at = now() WHERE id = $3 RETURNING *",
    [code, complexity, sessionId]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateCodingSession(
  sessionId: string,
  title: string,
  description: string,
  difficulty: string,
  platform: string,
  url?: string
) {
  const r = await db.query(
    "UPDATE coding_sessions SET problem_title = $1, problem_description = $2, difficulty = $3, platform = $4, problem_url = $5, updated_at = now() WHERE id = $6 RETURNING *",
    [title, description, difficulty, platform, url || null, sessionId]
  );
  return r.ok ? r.rows[0] : null;
}

// Mistake functions
export async function getMistakes() {
  const r = await db.query(
    "SELECT * FROM mistakes ORDER BY last_occurred_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createMistake(description: string, wrong: string, correct: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO mistakes (user_id, description, wrong_approach, correct_approach, last_occurred_at) VALUES ($1, $2, $3, $4, now()) RETURNING *",
    [userId, description, wrong, correct]
  );
  return r.ok ? r.rows[0] : null;
}

// Revision functions
export async function getRevisionItems() {
  const r = await db.query(
    "SELECT * FROM revision_items ORDER BY difficulty_rating DESC, created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createRevisionItem(content: string, type: string, difficulty: number, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO revision_items (user_id, content, item_type, difficulty_rating) VALUES ($1, $2, $3, $4) RETURNING *",
    [userId, content, type, difficulty]
  );
  return r.ok ? r.rows[0] : null;
}

// Study Progress functions
export async function getStudyProgress(days: number) {
  const r = await db.query(
    "SELECT * FROM study_progress ORDER BY date DESC LIMIT $1",
    [days]
  );
  return r.ok ? r.rows : [];
}

export async function recordStudyActivity(studyMinutes: number, questions: number, lectures: number, userId: string = DEFAULT_USER_ID) {
  const today = new Date().toISOString().split("T")[0];
  
  const updateResult = await db.query(
    "UPDATE study_progress SET study_time_minutes = study_time_minutes + $1, questions_attempted = questions_attempted + $2, lectures_watched = lectures_watched + $3, updated_at = now() WHERE date = $4 AND user_id = $5 RETURNING *",
    [studyMinutes, questions, lectures, today, userId]
  );
  
  if (!updateResult.ok || updateResult.rows.length === 0) {
    await db.query(
      "INSERT INTO study_progress (user_id, date, study_time_minutes, questions_attempted, lectures_watched) VALUES ($1, $2, $3, $4, $5)",
      [userId, today, studyMinutes, questions, lectures]
    );
  }
}

// Stats functions
export async function getTotalStats() {
  const [lectures, topics, mistakes, coding] = await Promise.all([
    db.query("SELECT COUNT(*) as count FROM lectures"),
    db.query("SELECT COUNT(*) as count FROM topics"),
    db.query("SELECT COUNT(*) as count FROM mistakes"),
    db.query("SELECT COUNT(*) as count FROM coding_sessions"),
  ]);
  
  return {
    totalLectures: parseInt(String(lectures.rows[0]?.count || 0)),
    totalTopics: parseInt(String(topics.rows[0]?.count || 0)),
    totalMistakes: parseInt(String(mistakes.rows[0]?.count || 0)),
    totalCodingProblems: parseInt(String(coding.rows[0]?.count || 0)),
  };
}

// Lecture Knowledge functions
export async function getLectureKnowledge(lectureId: string) {
  const r = await db.query(
    "SELECT * FROM lecture_knowledge WHERE lecture_id = $1 ORDER BY importance_score DESC",
    [lectureId]
  );
  return r.ok ? r.rows : [];
}

export async function saveLectureKnowledge(lectureId: string, category: string, content: string, importance: number, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO lecture_knowledge (user_id, lecture_id, category, content, importance_score) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [userId, lectureId, category, content, importance]
  );
  return r.ok ? r.rows[0] : null;
}

// Lecture Transcript functions
export async function getLectureTranscript(lectureId: string) {
  const r = await db.query(
    "SELECT * FROM lecture_transcripts WHERE lecture_id = $1 ORDER BY created_at ASC",
    [lectureId]
  );
  return r.ok ? r.rows[0] : null;
}

export async function saveLectureTranscript(lectureId: string, transcript: string) {
  const r = await db.query(
    "INSERT INTO lecture_transcripts (lecture_id, transcript_text) VALUES ($1, $2) RETURNING *",
    [lectureId, transcript]
  );
  return r.ok ? r.rows[0] : null;
}

// Memory functions
export async function getMemory() {
  const r = await db.query(
    "SELECT * FROM memory ORDER BY importance DESC, created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createMemory(content: string, memoryType: string, source?: string, userId: string = DEFAULT_USER_ID) {
  const r = await db.query(
    "INSERT INTO memory (user_id, content, memory_type, source) VALUES ($1, $2, $3, $4) RETURNING *",
    [userId, content, memoryType, source || null]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateMemoryAccess(memoryId: string) {
  const r = await db.query(
    "UPDATE memory SET last_accessed_at = now() WHERE id = $1",
    [memoryId]
  );
  return r.ok;
}

// Settings functions
export async function getSettings() {
  const r = await db.query(
    "SELECT setting_key, setting_value FROM app_settings"
  );
  const settings: Record<string, string> = {};
  if (r.ok) {
    r.rows.forEach((row: any) => {
      settings[row.setting_key] = row.setting_value;
    });
  }
  return settings;
}

export async function updateSettings(key: string, value: string) {
  const r = await db.query(
    "INSERT INTO app_settings (setting_key, setting_value) VALUES ($1, $2) ON CONFLICT (setting_key) DO UPDATE SET setting_value = $2, updated_at = now()",
    [key, value]
  );
  return r.ok;
}

// Notes functions
export async function getAllNotes() {
  const r = await db.query(
    "SELECT * FROM lecture_notes ORDER BY updated_at DESC"
  );
  return r.ok ? r.rows : [];
}
