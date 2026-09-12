import { db } from "@doable/data";

export interface Subject {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Lecture {
  id: string;
  subject_id: string;
  title: string;
  audio_url: string;
  duration_seconds: number;
  status: "pending" | "processing" | "completed" | "failed";
  recorded_at: string;
}

export interface Topic {
  id: string;
  name: string;
  subject_id: string;
  understanding_level: string;
  notes: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export interface Note {
  id: string;
  lecture_id: string;
  title: string;
  content: string;
  created_at: string;
}

export interface Mistake {
  id: string;
  description: string;
  wrong_approach?: string;
  occurrence_count: number;
  last_occurred_at: string;
  created_at: string;
}

export interface CodingSession {
  id: string;
  problem_title: string;
  problem_description: string;
  language: string;
  user_approach?: string;
  solution_code?: string;
  time_complexity?: string;
  problem_url?: string;
  difficulty: "easy" | "medium" | "hard";
  created_at: string;
}

export interface RevisionItem {
  id: string;
  content: string;
  item_type: string;
  difficulty_rating: number;
  times_reviewed: number;
}

export interface Profile {
  id: string;
  email: string;
  full_name?: string;
  avatar_url?: string;
  created_at: string;
}

// Profile functions
export async function getProfile(userId: string) {
  const r = await db.query<Profile>(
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
export async function getSubjects(userId: string) {
  const r = await db.query<Subject>(
    "SELECT * FROM subjects WHERE user_id = $1 ORDER BY created_at DESC",
    [userId]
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

// Lecture functions
export async function getLectures(userId: string) {
  const r = await db.query<Lecture>(
    "SELECT * FROM lectures WHERE user_id = $1 ORDER BY recorded_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createLecture(subjectId: string, title: string) {
  const r = await db.query(
    "INSERT INTO lectures (subject_id, title, status, recorded_at) VALUES ($1, $2, 'pending', now()) RETURNING *",
    [subjectId, title]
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

// Topic functions
export async function getTopics(userId: string) {
  const r = await db.query<Topic>(
    "SELECT * FROM topics WHERE user_id = $1 ORDER BY created_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createTopic(userId: string, name: string, subjectId?: string) {
  const r = await db.query(
    "INSERT INTO topics (user_id, name, subject_id, understanding_level) VALUES ($1, $2, $3, 'not_started') RETURNING *",
    [userId, name, subjectId || null]
  );
  return r.ok ? r.rows[0] : null;
}

// Conversation functions
export async function getConversations(userId: string) {
  const r = await db.query(
    "SELECT * FROM conversations WHERE user_id = $1 ORDER BY last_message_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createConversation(title?: string) {
  const r = await db.query(
    "INSERT INTO conversations (title, last_message_at) VALUES ($1, now()) RETURNING *",
    [title || "New Chat"]
  );
  return r.ok ? r.rows[0] : null;
}

export async function updateConversationTime(conversationId: string) {
  const r = await db.query(
    "UPDATE conversations SET last_message_at = now() WHERE id = $1",
    [conversationId]
  );
  return r.ok;
}

// Message functions
export async function getMessages(conversationId: string) {
  const r = await db.query<Message>(
    "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC",
    [conversationId]
  );
  return r.ok ? r.rows : [];
}

export async function createMessage(conversationId: string, role: string, content: string) {
  const r = await db.query(
    "INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING *",
    [conversationId, role, content]
  );
  return r.ok ? r.rows[0] : null;
}

// Coding Session functions
export async function getCodingSessions() {
  const r = await db.query<CodingSession>(
    "SELECT * FROM coding_sessions ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createCodingSession(
  url: string,
  title: string,
  description: string,
  language: string,
  approach: string,
  difficulty: string
) {
  const r = await db.query(
    "INSERT INTO coding_sessions (problem_url, problem_title, problem_description, language, user_approach, difficulty) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *",
    [url, title, description, language, approach, difficulty]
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

// Mistake functions
export async function getMistakes(userId: string) {
  const r = await db.query<Mistake>(
    "SELECT * FROM mistakes WHERE user_id = $1 ORDER BY last_occurred_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createMistake(description: string, wrong: string, correct: string) {
  const r = await db.query(
    "INSERT INTO mistakes (description, wrong_approach, correct_approach, last_occurred_at) VALUES ($1, $2, $3, now()) RETURNING *",
    [description, wrong, correct]
  );
  return r.ok ? r.rows[0] : null;
}

// Revision functions
export async function getRevisionItems(userId: string) {
  const r = await db.query<RevisionItem>(
    "SELECT * FROM revision_items WHERE user_id = $1 ORDER BY difficulty_rating DESC, created_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createRevisionItem(content: string, type: string, difficulty: number) {
  const r = await db.query(
    "INSERT INTO revision_items (content, item_type, difficulty_rating) VALUES ($1, $2, $3) RETURNING *",
    [content, type, difficulty]
  );
  return r.ok ? r.rows[0] : null;
}

// Study Progress functions
export async function getStudyProgress(userId: string, days: number) {
  const r = await db.query(
    "SELECT * FROM study_progress WHERE user_id = $1 ORDER BY date DESC LIMIT $2",
    [userId, days]
  );
  return r.ok ? r.rows : [];
}

export async function recordStudyActivity(userId: string, studyMinutes: number, questions: number, lectures: number) {
  const today = new Date().toISOString().split("T")[0];
  
  const updateResult = await db.query(
    "UPDATE study_progress SET study_time_minutes = study_time_minutes + $1, questions_attempted = questions_attempted + $2, lectures_watched = lectures_watched + $3, updated_at = now() WHERE user_id = $4 AND date = $5 RETURNING *",
    [studyMinutes, questions, lectures, userId, today]
  );
  
  if (!updateResult.ok || updateResult.rows.length === 0) {
    await db.query(
      "INSERT INTO study_progress (user_id, date, study_time_minutes, questions_attempted, lectures_watched) VALUES ($1, $2, $3, $4, $5)",
      [userId, today, studyMinutes, questions, lectures]
    );
  }
}

// Stats functions
export async function getTotalStats(userId: string) {
  const [lectures, topics, mistakes, coding] = await Promise.all([
    db.query("SELECT COUNT(*) as count FROM lectures WHERE user_id = $1", [userId]),
    db.query("SELECT COUNT(*) as count FROM topics WHERE user_id = $1", [userId]),
    db.query("SELECT COUNT(*) as count FROM mistakes WHERE user_id = $1", [userId]),
    db.query("SELECT COUNT(*) as count FROM coding_sessions WHERE user_id = $1", [userId]),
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

export async function saveLectureKnowledge(lectureId: string, category: string, content: string, importance: number) {
  const r = await db.query(
    "INSERT INTO lecture_knowledge (lecture_id, category, content, importance_score) VALUES ($1, $2, $3, $4) RETURNING *",
    [lectureId, category, content, importance]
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
export async function getMemory(userId: string) {
  const r = await db.query(
    "SELECT * FROM memory WHERE user_id = $1 ORDER BY importance DESC, created_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

export async function createMemory(content: string, memoryType: string, source?: string) {
  const r = await db.query(
    "INSERT INTO memory (content, memory_type, source) VALUES ($1, $2, $3) RETURNING *",
    [content, memoryType, source || null]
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
export async function getSettings(userId: string) {
  const r = await db.query(
    "SELECT setting_key, setting_value FROM app_settings WHERE user_id = $1",
    [userId]
  );
  const settings: Record<string, string> = {};
  if (r.ok) {
    r.rows.forEach((row: any) => {
      settings[row.setting_key] = row.setting_value;
    });
  }
  return settings;
}

export async function updateSettings(userId: string, key: string, value: string) {
  const r = await db.query(
    "INSERT INTO app_settings (setting_key, setting_value) VALUES ($1, $2) ON CONFLICT (setting_key) DO UPDATE SET setting_value = $2, updated_at = now()",
    [key, value]
  );
  return r.ok;
}

// Notes functions
export async function getAllNotes(userId: string) {
  const r = await db.query(
    "SELECT * FROM lecture_notes WHERE user_id = $1 ORDER BY updated_at DESC",
    [userId]
  );
  return r.ok ? r.rows : [];
}

// Subject delete
export async function deleteSubject(subjectId: string) {
  const r = await db.query(
    "DELETE FROM subjects WHERE id = $1 RETURNING *",
    [subjectId]
  );
  return r.ok ? r.rows[0] : null;
}
