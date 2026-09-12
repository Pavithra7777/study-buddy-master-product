import { useState, useEffect } from "react";
import { BookOpen, Plus, Search, FileText, Clock, ExternalLink } from "lucide-react";
import { getAllNotes } from "../lib/db";

interface Note {
  id: string;
  lecture_id: string;
  title: string | null;
  content: any;
  created_at: string;
  updated_at: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    setIsLoading(true);
    try {
      const data = await getAllNotes();
      setNotes((data as any[]) as Note[]);
    } catch (error) {
      console.warn("Failed to load notes:", error);
    }
    setIsLoading(false);
  };

  const filteredNotes = notes.filter((note) =>
    (note.title || "Untitled").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getPreview = (content: any) => {
    if (!content) return "No content";
    if (typeof content === "string") return content.slice(0, 100) + "...";
    if (typeof content === "object") return JSON.stringify(content).slice(0, 100) + "...";
    return "Note content";
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Notes</h1>
              <p className="text-sm text-gray-500">Your study notes in one place</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-full pl-12 pr-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-gray-500">Loading notes...</p>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No notes yet</p>
            <p className="text-sm text-gray-400 mt-1">Your notes will appear here</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {filteredNotes.map((note) => (
              <div
                key={note.id}
                className="bg-white border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-semibold text-gray-900">
                    {note.title || "Untitled Note"}
                  </h3>
                  <FileText className="w-5 h-5 text-blue-400" />
                </div>
                <p className="text-sm text-gray-500 mb-4 line-clamp-2">
                  {getPreview(note.content)}
                </p>
                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <Clock className="w-3 h-3" />
                  Updated {formatDate(note.updated_at)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
