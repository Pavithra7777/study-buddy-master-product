import { useState, useEffect } from "react";
import { Brain, Plus, Search, Sparkles, BookOpen, Lightbulb, Trash2, Clock } from "lucide-react";
import { getTopics, createTopic, getMemory, createMemory, getSubjects } from "../lib/db";
import type { Subject, MemoryItem } from "../lib/types";

interface KnowledgeTopic {
  id: string;
  name: string;
  subject_id: string | null;
  understanding_level: string | null;
  last_studied_at: string | null;
  created_at: string;
}

export default function KnowledgePage() {
  const [topics, setTopics] = useState<KnowledgeTopic[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [memory, setMemory] = useState<MemoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingTopic, setIsAddingTopic] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [topicsData, subjectsData, memoryData] = await Promise.all([
        getTopics(),
        getSubjects(),
        getMemory(),
      ]);
      setTopics((topicsData as any[]) as KnowledgeTopic[]);
      setSubjects((subjectsData as any[]) as Subject[]);
      setMemory((memoryData as any[]) as MemoryItem[]);
    } catch (error) {
      console.warn("Failed to load data:", error);
    }
  };

  const handleAddTopic = async () => {
    if (!newTopicName.trim()) return;
    try {
      await createTopic(newTopicName.trim(), selectedSubject || undefined);
      setNewTopicName("");
      setSelectedSubject("");
      setIsAddingTopic(false);
      loadData();
    } catch (error) {
      console.warn("Failed to add topic:", error);
    }
  };

  const filteredTopics = topics.filter((topic) =>
    topic.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getLevelColor = (level: string | null) => {
    switch (level) {
      case "mastered": return "bg-green-100 text-green-700";
      case "confident": return "bg-blue-100 text-blue-700";
      case "learning": return "bg-yellow-100 text-yellow-700";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <Brain className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Knowledge</h1>
              <p className="text-sm text-gray-500">Organize your learning</p>
            </div>
          </div>
          <button
            onClick={() => setIsAddingTopic(true)}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Topic
          </button>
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
              placeholder="Search topics..."
              className="w-full pl-12 pr-4 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </div>

        {isAddingTopic && (
          <div className="bg-white border rounded-xl p-4 mb-6 animate-fade-in">
            <h3 className="font-semibold text-gray-900 mb-3">Add New Topic</h3>
            <input
              type="text"
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="Topic name..."
              className="w-full px-4 py-2 border rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
              autoFocus
            />
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg mb-3 focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="">No subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={handleAddTopic}
                className="flex-1 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
              >
                Add Topic
              </button>
              <button
                onClick={() => setIsAddingTopic(false)}
                className="flex-1 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {filteredTopics.length === 0 && !isAddingTopic ? (
          <div className="text-center py-12 text-gray-500">
            <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No topics yet</p>
            <p className="text-sm text-gray-400 mt-1">Start by adding a topic above</p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                className="bg-white border rounded-xl p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="font-medium text-gray-900">{topic.name}</h3>
                  <span className={`text-xs px-2 py-1 rounded-full ${getLevelColor(topic.understanding_level)}`}>
                    {topic.understanding_level || "new"}
                  </span>
                </div>
                {topic.last_studied_at && (
                  <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                    <Clock className="w-3 h-3" />
                    Last studied: {new Date(topic.last_studied_at).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {memory.length > 0 && (
          <div className="mt-8">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-yellow-500" />
              Saved Insights
            </h2>
            <div className="grid grid-cols-2 gap-4">
              {memory.map((item) => (
                <div key={item.id} className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-100 rounded-xl p-4">
                  <p className="text-sm text-gray-900">{item.content}</p>
                  {item.source && (
                    <p className="text-xs text-gray-500 mt-2">Source: {item.source}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
