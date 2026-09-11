import { useState, useEffect } from "react";
import { Search, Filter, BookOpen, FileText, Clock, Tag, ChevronRight, Sparkles, Download, Share2 } from "lucide-react";
import { getAllNotes } from "../lib/db";

interface Note {
  id: string;
  lecture_id: string;
  title: string;
  content: string;
  notion_page_id?: string;
  notion_synced_at?: string;
  created_at: string;
  updated_at: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    setIsLoading(true);
    try {
      const data = await getAllNotes();
      setNotes(data);
    } catch (error) {
      console.error("Failed to load notes:", error);
      setNotes(generateSampleNotes());
    }
    setIsLoading(false);
  };

  const generateSampleNotes = (): Note[] => [
    {
      id: "1",
      lecture_id: "lec1",
      title: "Introduction to Calculus",
      content: "## Key Concepts\n\nCalculus is the mathematical study of continuous change...\n\n### Derivatives\nThe derivative of a function f(x) represents the rate of change...\n\n### Integrals\nAn integral calculates the area under a curve...",
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    },
    {
      id: "2",
      lecture_id: "lec2",
      title: "Data Structures: Binary Trees",
      content: "## Binary Trees\n\nA binary tree is a hierarchical data structure...\n\n### Properties\n- Each node has at most two children\n- Left and right subtrees are also binary trees\n\n### Traversal Methods\n1. In-order\n2. Pre-order\n3. Post-order",
      created_at: new Date(Date.now() - 172800000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
    },
  ];

  const filteredNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Notes</h1>
              <p className="text-sm text-gray-500">{notes.length} notes</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              Export
            </button>
            <button className="px-3 py-1.5 text-sm font-medium bg-blue-600 text-white hover:bg-blue-700 rounded-lg flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              AI Summarize
            </button>
          </div>
        </div>

        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-80 border-r bg-gray-50 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-gray-500">Loading...</div>
          ) : filteredNotes.length === 0 ? (
            <div className="p-4 text-center">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm text-gray-500">No notes found</p>
            </div>
          ) : (
            <div className="p-2">
              {filteredNotes.map((note) => (
                <button
                  key={note.id}
                  onClick={() => setSelectedNote(note)}
                  className={`w-full p-3 rounded-xl text-left mb-1 transition-colors ${
                    selectedNote?.id === note.id ? "bg-blue-100" : "hover:bg-white"
                  }`}
                >
                  <h3 className="font-medium text-gray-900 text-sm line-clamp-1">{note.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{note.content.slice(0, 80)}...</p>
                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    {formatDate(note.updated_at)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto bg-white">
          {selectedNote ? (
            <div className="max-w-3xl mx-auto p-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{selectedNote.title}</h1>
                  <p className="text-sm text-gray-500 mt-1">
                    Last updated {formatDate(selectedNote.updated_at)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg">
                    <Share2 className="w-5 h-5" />
                  </button>
                  <button className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    Improve
                  </button>
                </div>
              </div>

              <div className="prose max-w-none">
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                  {selectedNote.content.split("\n").map((line, i) => {
                    if (line.startsWith("## ")) {
                      return <h2 key={i} className="text-xl font-bold text-gray-900 mt-6 mb-3">{line.slice(3)}</h2>;
                    }
                    if (line.startsWith("### ")) {
                      return <h3 key={i} className="text-lg font-semibold text-gray-800 mt-4 mb-2">{line.slice(4)}</h3>;
                    }
                    if (line.startsWith("- ")) {
                      return <li key={i} className="ml-4">{line.slice(2)}</li>;
                    }
                    if (line.match(/^\d+\./)) {
                      return <li key={i} className="ml-4">{line.replace(/^\d+\.\s*/, "")}</li>;
                    }
                    if (line.trim() === "") {
                      return <br key={i} />;
                    }
                    return <p key={i} className="my-2">{line}</p>;
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a note to view</p>
                <p className="text-sm">Choose from your notes on the left</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
