import { useState, useEffect } from "react";
import { BookOpen, Search, Plus, Tag, Trash2, Sparkles, ChevronRight, Brain, Database } from "lucide-react";
import { getTopics, createTopic, getSubjects, getMemory } from "../lib/db";
import { ai } from "@doable/ai";

interface KnowledgeTopic {
  id: string;
  name: string;
  subject_id: string;
  understanding_level: string;
  notes: string;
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
  const [selectedSubjectForTopic, setSelectedSubjectForTopic] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [memoryItems, setMemoryItems] = useState<MemoryItem[]>([]);
  const [showMemory, setShowMemory] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [topicsData, subjectsData] = await Promise.all([
        getTopics(),
        getSubjects(),
      ]);
      setTopics(topicsData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error("Failed to load knowledge:", error);
    }
  };

  const loadMemory = async () => {
    try {
      const data = await getMemory("");
      setMemoryItems(data);
      setShowMemory(true);
    } catch (error) {
      console.error("Failed to load memory:", error);
    }
  };

  const handleAddTopic = async () => {
    if (!newTopicName.trim() || !selectedSubjectForTopic) return;
    try {
      await createTopic("", newTopicName.trim(), selectedSubjectForTopic);
      setNewTopicName("");
      setSelectedSubjectForTopic("");
      setIsAddingTopic(false);
      loadData();
    } catch (error) {
      console.error("Failed to add topic:", error);
    }
  };

  const generateInsights = async () => {
    setIsGenerating(true);
    try {
      const prompt = `Based on these study topics, provide 3-5 key insights or connections:\n\n${topics.map((t) => `${t.name} (${t.understanding_level})`).join("\n")}`;
      let response = "";
      for await (const token of ai.chat([{ role: "user", content: prompt }])) {
        response += token;
      }
      alert(response);
    } catch (error) {
      console.error("Failed to generate insights:", error);
    }
    setIsGenerating(false);
  };

  const filteredTopics = topics.filter((topic) => {
    const matchesSearch = topic.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === "all" || topic.subject_id === selectedSubject;
    return matchesSearch && matchesSubject;
  });

  const getSubjectColor = (subjectId: string) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.color || "#6366f1";
  };

  const getSubjectName = (subjectId: string) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.name || "Unknown";
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Knowledge Graph</h1>
              <p className="text-sm text-gray-500">{topics.length} topics learned</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={loadMemory}
              className="px-4 py-2 text-sm font-medium text-purple-600 hover:bg-purple-50 rounded-lg flex items-center gap-2"
            >
              <Brain className="w-4 h-4" />
              Memory
            </button>
            <button
              onClick={generateInsights}
              disabled={isGenerating || topics.length === 0}
              className="px-4 py-2 text-sm font-medium bg-purple-600 text-white hover:bg-purple-700 rounded-lg flex items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {isGenerating ? "Analyzing..." : "AI Insights"}
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
              <select
                value={selectedSubjectForTopic}
                onChange={(e) => setSelectedSubjectForTopic(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="">Select subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  onClick={handleAddTopic}
                  disabled={!newTopicName.trim() || !selectedSubjectForTopic}
                  className="flex-1 px-3 py-1.5 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 disabled:opacity-50"
                >
                  Add
                </button>
                <button
                  onClick={() => {
                    setIsAddingTopic(false);
                    setNewTopicName("");
                    setSelectedSubjectForTopic("");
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
              className="bg-white rounded-xl border hover:shadow-md transition-all p-4 group"
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-3 h-3 rounded-full mt-1"
                  style={{ backgroundColor: getSubjectColor(topic.subject_id) }}
                />
                <span className={`text-xs px-2 py-1 rounded-full ${understandingLabels[topic.understanding_level]?.color || "bg-gray-100 text-gray-600"}`}>
                  {understandingLabels[topic.understanding_level]?.label || topic.understanding_level}
                </span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{topic.name}</h3>
              <p className="text-sm text-gray-500 mb-3">{getSubjectName(topic.subject_id)}</p>
              {topic.notes && (
                <p className="text-xs text-gray-600 line-clamp-2 bg-gray-50 rounded-lg p-2">
                  {topic.notes}
                </p>
              )}
              <button className="mt-3 text-purple-600 text-sm font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                View details <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ))}

          {!isAddingTopic && (
            <button
              onClick={() => setIsAddingTopic(true)}
              className="bg-white rounded-xl border-2 border-dashed border-gray-200 hover:border-purple-300 p-4 flex items-center justify-center gap-2 text-gray-500 hover:text-purple-600 transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span className="font-medium">Add Topic</span>
            </button>
          )}
        </div>

        {filteredTopics.length === 0 && !isAddingTopic && (
          <div className="text-center py-16">
            <Database className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No topics yet</h3>
            <p className="text-gray-500 mb-4">Start building your knowledge base by adding topics</p>
            <button
              onClick={() => setIsAddingTopic(true)}
              className="px-4 py-2 bg-purple-600 text-white font-medium rounded-lg hover:bg-purple-700"
            >
              Add your first topic
            </button>
          </div>
        )}
      </div>

      {showMemory && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-lg font-bold">Memory Bank</h2>
              <button onClick={() => setShowMemory(false)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {memoryItems.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No memory items found</p>
              ) : (
                <div className="space-y-3">
                  {memoryItems.map((item, i) => (
                    <div key={i} className="p-3 bg-gray-50 rounded-xl">
                      <span className="text-xs text-purple-600 font-medium">{item.source}</span>
                      <p className="text-sm text-gray-700 mt-1">{item.content}</p>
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
