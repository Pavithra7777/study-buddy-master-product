export interface Subject {
  id: string;
  user_id: string;
  name: string;
  color: string | null;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

export interface Lecture {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string | null;
  recorded_at: string;
  duration_seconds: number | null;
  audio_url: string | null;
  status: string | null;
  created_at: string;
  updated_at: string;
}

export interface Topic {
  id: string;
  user_id: string;
  subject_id: string | null;
  name: string;
  understanding_level: string | null;
  last_studied_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  lecture_id: string;
  user_id: string;
  subject_id: string | null;
  title: string | null;
  content: any;
  notion_page_id: string | null;
  notion_synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface MemoryItem {
  id: string;
  user_id: string;
  memory_type: string;
  content: string;
  related_topics: any;
  related_lectures: any;
  source: string | null;
  importance: number | null;
  last_accessed_at: string | null;
  created_at: string;
}

export interface KnowledgeTopic {
  id: string;
  user_id: string;
  subject_id: string | null;
  name: string;
  understanding_level: string | null;
  last_studied_at: string | null;
  created_at: string;
  updated_at: string;
}
