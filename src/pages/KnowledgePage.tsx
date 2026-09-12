import { useState, useEffect } from "react";
import { BookOpen, Search, Plus, Sparkles, ChevronRight, Brain, Database } from "lucide-react";
import { getTopics, createTopic, getSubjects, getMemory, recordStudyActivity } from "../lib/db";
import { ai } from "@doable/ai";

interface KnowledgeTopic {
  id: string;
  name: string;
  subject_id: string | null;
  understanding_level: string | null;
  created_at: string;
}

interface Subject {
  id: string;
  name: string;
  color: string;
}

interface MemoryItem {
  content: string;
  source: string;
}

const understandingLabels: Record<string, { label: string; color: string }> = {
  not_started: { label: "Not Started", color: "bg-gray-100 text-gray-600" },
  introduced: { label: "Introduced", color: "bg-blue-100 text-blue-700" },
  learning: { label: "Learning", color: "bg-indigo-100 text-indigo-700" },
  understood: { label: "Understood", color: "bg-green-100 text-green-700" },
  needs_revision: { label: "Needs Review", color: "bg-yellow-100 text-yellow-700" },
  weak: { label: "Weak", color: "bg-orange-100 text-orange-700" },
  mastered: { label: "Mastered", color: "bg-emerald-100 text-emerald-700" },
};

export default function KnowledgePage() {
  const [topics, setTopics] = useState<KnowledgeTopic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<string>("all");
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>([]);
  const [showMemory, setShowMemory] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [topicsData, subjectsData] = await Promise.all([
        getTopics() as unknown as Promise<KnowledgeTopic[]>,
        getSubjects() as unknown as Promise<Subject[]>,
      ]);
      setTopics(topicsData);
      setSubjects(subjectsData);
    } catch (error) {
      console.warn("Failed to load knowledge:", error);
    }
  };

  const loadMemory = async () => {
    try {
      const data = await getMemory() as unknown as MemoryItem[];
      setMemoryItems(data);
      setShowMemory(true);
    } catch (error) {
      console.warn("Failed to load memory:", error);
    }
  };

  const handleAddTopic = async () => {
    if (!newTopicName.trim()) return;
    try {
      await createTopic(newTopicName.trim());
      // Track topic creation for Progress page
      try {
        await recordStudyActivity(5, 0, 0); // 5 min estimated, 0 questions, 0 lectures
      } catch (trackError) {
        console.warn("Failed to track activity:", trackError);
      }
      setNewTopicName("");
      setIsAddingTopic(false);
      loadData();
    } catch (error) {
      console.warn("Failed to add topic:", error);
    }
  };

  const generateInsights = async () => {
    setIsGenerating(true);
    try {
      const prompt = `Based on these study topics, provide 3-5 key insights or connections:\n\n${topics.map((t) => `${t.name} (${t.understanding_level || 'unknown'})`).join("\n")}`;
      let response = "";
      for await (const token of ai.chat([{ role: "user", content: prompt }])) {
        response += token;
      }
      alert(response);
    } catch (error) {
      console.warn("Failed to generate insights:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const getSubjectColor = (subjectId: string | null) => {
    if (!subjectId) return "bg-gray-100 text-gray-600";
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.color || "bg-gray-100 text-gray-600";
  };

  const getSubjectName = (subjectId: string | null) => {
    if (!subjectId) return "No Subject";
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.name || "Unknown";
  };

  const filteredTopics = topics.filter((topic) => {
    const matchesSearch = topic.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === "all" || topic.subject_id === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <header className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Knowledge Hub</h1>
              <p className="text-sm text-gray-500">Master your subjects</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setMemoryItems([]);
                setShowMemory(true);
              }}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-purple-600 hover:bg-purple-50 rounded-xl transition-colors"
            >
              <Brain className="w-4 h-4" />
              AI Insights
            </button>
            <button
              onClick={generateInsights}
              disabled={isGenerating}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 disabled:opacity-50 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              {isGenerating ? "Generating..." : "Generate Insights"}
            </button>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="all">All Subjects</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isAddingTopic && (
            <div className="bg-white rounded-xl border-2 border-dashed border-purple-300 p-4">
              <input
                type="text"
                value={newTopicName}
                onChange={(e) => setNewTopicName(e.target.value)}
                placeholder="Topic name..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddTopic}
                  disabled={!newTopicName.trim()}
                  className="flex-1 px-3 py-1.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setIsAddingTopic(false);
                    setNewTopicName("");
                  }}
                  className="px-3 py-1.5 text-gray-600 text-sm font-medium hover:bg-gray-100 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {filteredTopics.map((topic) => (
            <div
              key={topic.id}
              className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{topic.name}</h3>
                  <span className={`inline-block mt-1 text-xs px-2 py-0.5 rounded-full ${understandingLabels[topic.understanding_level || 'not_started']?.color || 'bg-gray-100 text-gray-600'}`}>
                    {understandingLabels[topic.understanding_level || 'not_started']?.label || 'Not Started'}
                  </span>
                </div>
                <button className="p-1 hover:bg-gray-100 rounded">
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className={`${topic.subject_id ? 'text-gray-600' : 'text-gray-400'}`}>
                  {getSubjectName(topic.subject_id)}
                </span>
                <span className="text-gray-400 text-xs">
                  {new Date(topic.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}

          {!isAddingTopic && filteredTopics.length === 0 && (
            <div className="col-span-full text-center py-12">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">No topics yet</h3>
              <p className="text-gray-500 text-sm mb-4">Start building your knowledge base</p>
              <button
                onClick={() => setIsAddingTopic(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-xl hover:bg-purple-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Topic
              </button>
            </div>
          )}
        </div>
      </div>

      {showMemory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Brain className="w-5 h-5 text-purple-600" />
                <h3 className="text-lg font-semibold text-gray-900">AI Memory</h3>
              </div>
              <button
                onClick={() => setShowMemory(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {memoryItems.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No insights yet. Add topics to get AI-powered insights!</p>
              ) : (
                <div className="space-y-4">
                  {memoryItems.map((item, index) => (
                    <div key={index} className="bg-purple-50 rounded-lg p-4">
                      <p className="text-purple-900 whitespace-pre-wrap">{item.content}</p>
                      <p className="text-purple-600 text-xs mt-2">Source: {item.source}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
