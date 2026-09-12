import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { createProfile, getSubjects, createSubject, type Subject } from "./db";

interface User {
  id: string;
  email: string;
  name?: string;
}

interface AppContextType {
  user: User | null;
  userId: string | null;
  loading: boolean;
  subjects: Subject[];
  currentSubject: Subject | null;
  setCurrentSubject: (s: Subject | null) => void;
  refreshSubjects: () => Promise<void>;
  addSubject: (name: string, color: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [currentSubject, setCurrentSubject] = useState<Subject | null>(null);

  useEffect(() => {
    initUser(userId);
  }, [userId]);

  async function initUser(id: string) {
    try {
      await createProfile(id, "local@studybuddy.app", "Study Buddy User");
      const subs = await getSubjects(id) as unknown as { id: string; user_id: string; name: string; color: string; created_at: string; }[];
      setSubjects(subs);
      setUser({ id, email: "local@studybuddy.app" });
    } catch (e) {
      console.warn("Failed to init user", e);
    } finally {
      setLoading(false);
    }
  }

  async function refreshSubjects() {
    const subs = await getSubjects(userId) as unknown as { id: string; user_id: string; name: string; color: string; created_at: string; }[];
    setSubjects(subs);
  }

  async function addSubject(name: string, color: string) {
    await createSubject(userId, name, color);
    await refreshSubjects();
  }

  return (
    <AppContext.Provider value={{ user, userId, loading, subjects, currentSubject, setCurrentSubject, refreshSubjects, addSubject }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
