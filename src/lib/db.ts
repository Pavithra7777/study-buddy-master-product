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
  understanding_level: "not_started" | "introduced" | "learning" | "understood" | "needs_revision" | "weak" | "mastered";
  notes: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  diagram_url?: string;
  created_at: string;
}

export interface Note {
  id: string;
  lecture_id: string;
  title: string;
  content: string;
  subject_id?: string;
  notion_page_id?: string;
  notion_synced_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Mistake {
  id: string;
  description: string;
  recurrence_pattern?: string;
  occurrence_count: number;
  last_seen: string;
  created_at: string;
}

export interface CodingSession {
  id: string;
  problem_title: string;
  problem_description: string;
  language: string;
  approach: string;
  solution_code?: string;
  complexity_analysis?: string;
  difficulty: "easy" | "medium" | "hard";
  created_at: string;
}

export interface RevisionItem {
  id: string;
  content: string;
  item_type: "concept" | "formula" | "code" | "question" | "mistake";
  difficulty_rating: number;
  times_reviewed: number;
  created_at: string;
}

export interface StudyProgress {
  date: string;
  study_time_minutes: number;
  questions_attempted: number;
  lectures_watched: number;
}

export interface Memory {
  id: string;
  content: string;
  source: string;
  created_at: string;
}

// Profile
export async function createProfile(userId: string, email: string, name: string): Promise<void> {
  if (!userId) return;
  await db.query(
    "INSERT OR IGNORE INTO profiles (id, email, name) VALUES ($1, $2, $3)",
    [userId, email, name]
  );
}

export async function getProfile(userId: string) {
  if (!userId) return null;
  const r = await db.query<{ id: string; email: string; name: string }>(
    "SELECT id, email, name FROM profiles WHERE id = $1",
    [userId]
  );
  return r.ok && r.rows[0] ? r.rows[0] : null;
}

// Subjects
export async function getSubjects(_userId?: string): Promise<Subject[]> {
  const r = await db.query<Subject>(
    "SELECT id, name, color, created_at FROM subjects ORDER BY name"
  );
  return r.ok ? r.rows : [];
}

export async function createSubject(_userId: string, name: string, color: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO subjects (name, color) VALUES ($1, $2) RETURNING id",
    [name, color]
  );
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function updateSubject(id: string, name: string, color: string): Promise<void> {
  await db.query("UPDATE subjects SET name = $1, color = $2 WHERE id = $3", [name, color, id]);
}

export async function deleteSubject(id: string): Promise<void> {
  await db.query("DELETE FROM subjects WHERE id = $1", [id]);
}

// Lectures
export async function getLectures(_userId?: string): Promise<Lecture[]> {
  const r = await db.query<Lecture>(
    "SELECT id, subject_id, title, audio_url, duration_seconds, status, recorded_at FROM lectures ORDER BY recorded_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function getLectureById(id: string): Promise<Lecture | null> {
  const r = await db.query<Lecture>("SELECT * FROM lectures WHERE id = $1", [id]);
  return r.ok && r.rows[0] ? r.rows[0] : null;
}

export async function createLecture(_userId: string, subjectId: string, title: string, audioUrl: string, durationSeconds: number): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO lectures (subject_id, title, audio_url, duration_seconds) VALUES ($1, $2, $3, $4) RETURNING id",
    [subjectId, title, audioUrl, durationSeconds]
  );
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function updateLectureStatus(id: string, status: Lecture["status"]): Promise<void> {
  await db.query("UPDATE lectures SET status = $1 WHERE id = $2", [status, id]);
}

export async function saveLectureTranscript(lectureId: string, transcript: string): Promise<void> {
  await db.query("INSERT INTO lecture_transcripts (lecture_id, transcript) VALUES ($1, $2)", [lectureId, transcript]);
}

export async function getLectureTranscript(lectureId: string): Promise<string | null> {
  const r = await db.query<{ transcript: string }>(
    "SELECT transcript FROM lecture_transcripts WHERE lecture_id = $1 ORDER BY created_at DESC LIMIT 1",
    [lectureId]
  );
  return r.ok && r.rows[0] ? r.rows[0].transcript : null;
}

export async function saveLectureKnowledge(lectureId: string, knowledge: string): Promise<void> {
  await db.query("INSERT INTO lecture_knowledge (lecture_id, content) VALUES ($1, $2)", [lectureId, knowledge]);
}

export async function getLectureKnowledge(lectureId: string): Promise<string | null> {
  const r = await db.query<{ content: string }>(
    "SELECT content FROM lecture_knowledge WHERE lecture_id = $1 ORDER BY created_at DESC LIMIT 1",
    [lectureId]
  );
  return r.ok && r.rows[0] ? r.rows[0].content : null;
}

export async function getLatestLecture(_userId?: string): Promise<Lecture | null> {
  const r = await db.query<Lecture>(
    "SELECT * FROM lectures ORDER BY recorded_at DESC LIMIT 1"
  );
  return r.ok && r.rows[0] ? r.rows[0] : null;
}

// Topics
export async function getTopics(_userId?: string): Promise<Topic[]> {
  const r = await db.query<Topic>(
    "SELECT id, name, subject_id, understanding_level, notes, created_at FROM topics ORDER BY name"
  );
  return r.ok ? r.rows : [];
}

export async function createTopic(_userId: string, name: string, subjectId: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO topics (name, subject_id) VALUES ($1, $2) RETURNING id",
    [name, subjectId]
  );
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function updateTopicLevel(id: string, level: Topic["understanding_level"]): Promise<void> {
  await db.query("UPDATE topics SET understanding_level = $1 WHERE id = $2", [level, id]);
}

export async function updateTopicUnderstanding(id: string, understandingLevel: Topic["understanding_level"]): Promise<void> {
  await db.query("UPDATE topics SET understanding_level = $1 WHERE id = $2", [understandingLevel, id]);
}

// Conversations
export async function getConversations(_userId?: string): Promise<Array<{ id: string; title: string; created_at: string; updated_at: string }>> {
  const r = await db.query(
    "SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC LIMIT 50"
  );
  return r.ok ? r.rows as Array<{ id: string; title: string; created_at: string; updated_at: string }> : [];
}

export async function createConversation(_userId: string, title: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO conversations (title) VALUES ($1) RETURNING id",
    [title]
  );
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function getMessages(conversationId: string): Promise<Message[]> {
  const r = await db.query<Message>(
    "SELECT id, conversation_id, role, content, diagram_url, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at",
    [conversationId]
  );
  return r.ok ? r.rows : [];
}

export async function createMessage(conversationId: string, role: "user" | "assistant", content: string, diagramUrl?: string): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO messages (conversation_id, role, content, diagram_url) VALUES ($1, $2, $3, $4) RETURNING id",
    [conversationId, role, content, diagramUrl ?? null]
  );
  if (r.ok) {
    await db.query("UPDATE conversations SET updated_at = now() WHERE id = $1", [conversationId]);
  }
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function saveMessage(conversationId: string, role: "user" | "assistant", content: string, diagramUrl?: string): Promise<void> {
  await createMessage(conversationId, role, content, diagramUrl);
}

// Notes
export async function getLectureNotes(_userId: string, lectureId: string): Promise<Note | null> {
  const r = await db.query<Note>(
    "SELECT * FROM lecture_notes WHERE lecture_id = $1",
    [lectureId]
  );
  return r.ok && r.rows[0] ? r.rows[0] : null;
}

export async function saveLectureNotes(lectureId: string, title: string, content: string): Promise<void> {
  await db.query(
    "INSERT INTO lecture_notes (lecture_id, title, content) VALUES ($1, $2, $3) ON CONFLICT(lecture_id) DO UPDATE SET title = $2, content = $3, updated_at = now()",
    [lectureId, title, content]
  );
}

export async function getAllNotes(_userId?: string): Promise<Note[]> {
  const r = await db.query<Note>(
    "SELECT * FROM lecture_notes ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

// Mistakes
export async function getMistakes(_userId?: string): Promise<Mistake[]> {
  const r = await db.query<Mistake>(
    "SELECT id, description, recurrence_pattern, occurrence_count, last_seen, created_at FROM mistakes ORDER BY occurrence_count DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createMistake(_userId: string, description: string, pattern?: string): Promise<void> {
  await db.query(
    "INSERT INTO mistakes (description, recurrence_pattern) VALUES ($1, $2)",
    [description, pattern ?? null]
  );
}

export async function incrementMistakeCount(id: string): Promise<void> {
  await db.query("UPDATE mistakes SET occurrence_count = occurrence_count + 1, last_seen = now() WHERE id = $1", [id]);
}

// Coding Sessions
export async function getCodingSessions(_userId?: string): Promise<CodingSession[]> {
  const r = await db.query<CodingSession>(
    "SELECT * FROM coding_sessions ORDER BY created_at DESC"
  );
  return r.ok ? r.rows : [];
}

export async function createCodingSession(
  _userId: string,
  problemTitle: string,
  problemDescription: string,
  language: string,
  approach: string,
  difficulty: CodingSession["difficulty"]
): Promise<string> {
  const r = await db.query<{ id: string }>(
    "INSERT INTO coding_sessions (problem_title, problem_description, language, approach, difficulty) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [problemTitle, problemDescription, language, approach, difficulty]
  );
  return r.ok && r.rows[0] ? r.rows[0].id : "";
}

export async function updateCodingSolution(id: string, solution: string, complexity: string): Promise<void> {
  await db.query("UPDATE coding_sessions SET solution_code = $1, complexity_analysis = $2 WHERE id = $3", [solution, complexity, id]);
}

// Revision Items
export async function getRevisionItems(_userId?: string): Promise<RevisionItem[]> {
  const r = await db.query<RevisionItem>(
    "SELECT * FROM revision_items ORDER BY difficulty_rating DESC, created_at"
  );
  return r.ok ? r.rows : [];
}

export async function createRevisionItem(_userId: string, itemType: RevisionItem["item_type"], content: string, difficultyRating = 3): Promise<void> {
  await db.query(
    "INSERT INTO revision_items (content, item_type, difficulty_rating) VALUES ($1, $2, $3)",
    [content, itemType, difficultyRating]
  );
}

export async function markRevisionReviewed(id: string): Promise<void> {
  await db.query("UPDATE revision_items SET times_reviewed = times_reviewed + 1 WHERE id = $1", [id]);
}

// Study Progress
export async function getStudyProgress(_userId?: string, days: number = 30): Promise<StudyProgress[]> {
  const r = await db.query<StudyProgress>(
    "SELECT date, study_time_minutes, questions_attempted, lectures_watched FROM study_progress ORDER BY date DESC LIMIT $1",
    [days]
  );
  return r.ok ? r.rows : [];
}

export async function updateStudyProgress(_userId: string, date: string, studyMinutes: number, lectures: number): Promise<void> {
  await db.query(
    "INSERT INTO study_progress (date, study_time_minutes, lectures_watched) VALUES ($1, $2, $3)",
    [date, studyMinutes, lectures]
  );
}

// Stats
export async function getTotalStats(_userId?: string): Promise<{ totalLectures: number; totalTopics: number; totalMistakes: number; totalCodingProblems: number }> {
  const [lectures, topics, mistakes, coding] = await Promise.all([
    db.query<{ count: number }>("SELECT COUNT(*) as count FROM lectures"),
    db.query<{ count: number }>("SELECT COUNT(*) as count FROM topics"),
    db.query<{ count: number }>("SELECT COUNT(*) as count FROM mistakes"),
    db.query<{ count: number }>("SELECT COUNT(*) as count FROM coding_sessions"),
  ]);

  return {
    totalLectures: lectures.ok && lectures.rows[0] ? Number(lectures.rows[0].count) : 0,
    totalTopics: topics.ok && topics.rows[0] ? Number(topics.rows[0].count) : 0,
    totalMistakes: mistakes.ok && mistakes.rows[0] ? Number(mistakes.rows[0].count) : 0,
    totalCodingProblems: coding.ok && coding.rows[0] ? Number(coding.rows[0].count) : 0,
  };
}

// Memory
export async function getMemory(_userId?: string, _query?: string): Promise<Memory[]> {
  const r = await db.query<Memory>(
    "SELECT id, content, 'topic' as source, created_at FROM topics ORDER BY created_at DESC LIMIT 50"
  );
  return r.ok ? r.rows : [];
}

export async function searchMemory(_userId: string, query: string): Promise<Array<{ content: string; source: string; score: number }>> {
  const r = await db.query(
    "SELECT content, 'topic' as source FROM topics WHERE name LIKE $1 OR notes LIKE $1 UNION SELECT content, 'knowledge' as source FROM lecture_knowledge WHERE content LIKE $1",
    [`%${query}%`]
  );
  return r.ok ? r.rows.map((row: Record<string, unknown>) => ({ content: String(row.content || ""), source: String(row.source || ""), score: 0.5 })) : [];
}

// Settings
export async function getSettings(_userId?: string): Promise<Record<string, string>> {
  const r = await db.query<{ key: string; value: string }>(
    "SELECT key, value FROM app_settings"
  );
  if (!r.ok) return {};
  return r.rows.reduce((acc, row) => ({ ...acc, [row.key]: row.value }), {});
}

export async function updateSettings(_userId: string, settings: Record<string, unknown>): Promise<void> {
  for (const [key, value] of Object.entries(settings)) {
    await db.query(
      "INSERT INTO app_settings (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = $2",
      [key, String(value)]
    );
  }
}
