import { useState, useEffect } from "react";
import { Code, Play, CheckCircle, XCircle, Clock, Lightbulb, Save, RotateCcw, Link2, Loader2, Copy, Terminal, Plus, Edit3 } from "lucide-react";
import { getCodingSessions, createCodingSession, updateCodingSolution, recordStudyActivity } from "../lib/db";

interface Problem {
  id?: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  language: string;
}

interface CodingSession {
  id: string;
  problem_title: string;
  problem_description: string;
  language: string;
  user_approach: string;
  solution_code: string | null;
  time_complexity: string | null;
  created_at: string;
}

const SAMPLE_PROBLEMS: Problem[] = [
  {
    title: "Two Sum",
    description: "Given an array of integers, return indices of the two numbers that add up to a specific target.",
    difficulty: "easy",
    language: "javascript",
  },
  {
    title: "Valid Parentheses",
    description: "Given a string containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.",
    difficulty: "easy",
    language: "javascript",
  },
  {
    title: "Merge Two Sorted Lists",
    description: "Merge two sorted linked lists and return it as a sorted list.",
    difficulty: "medium",
    language: "javascript",
  },
];

export default function CodeLabPage() {
  const [sessions, setSessions] = useState<CodingSession[]>([]);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [userCode, setUserCode] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showProblems, setShowProblems] = useState(false);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const data = await getCodingSessions();
      setSessions((data as any[]) as CodingSession[]);
    } catch (error) {
      console.warn("Failed to load sessions:", error);
    }
  };

  const startProblem = (problem: Problem) => {
    setSelectedProblem(problem);
    setUserCode(`// ${problem.title}\n// ${problem.description}\n\n`);
    setShowProblems(false);
  };

  const saveSession = async () => {
    if (!selectedProblem || !userCode.trim()) return;
    
    setIsSaving(true);
    try {
      await createCodingSession(
        selectedProblem.title,
        selectedProblem.description,
        selectedProblem.language,
        userCode,
        selectedProblem.difficulty,
        undefined
      );
      await recordStudyActivity(15, 1, 0);
      loadSessions();
    } catch (error) {
      console.warn("Failed to save session:", error);
    }
    setIsSaving(false);
  };

  const runCode = async () => {
    setIsRunning(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsRunning(false);
  };

  const copyCode = () => {
    navigator.clipboard.writeText(userCode);
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy": return "bg-green-100 text-green-700";
      case "medium": return "bg-yellow-100 text-yellow-700";
      case "hard": return "bg-red-100 text-red-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Code className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Code Lab</h1>
              <p className="text-sm text-gray-500">Practice coding problems</p>
            </div>
          </div>
          <button
            onClick={() => setShowProblems(!showProblems)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Problem
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-hidden flex">
        <div className="flex-1 flex flex-col p-6">
          {showProblems ? (
            <div className="max-w-2xl mx-auto w-full">
              <h2 className="font-semibold text-gray-900 mb-4">Select a Problem</h2>
              <div className="space-y-3">
                {SAMPLE_PROBLEMS.map((problem, index) => (
                  <div
                    key={index}
                    onClick={() => startProblem(problem)}
                    className="bg-white border rounded-xl p-4 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium text-gray-900">{problem.title}</h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${getDifficultyColor(problem.difficulty)}`}>
                        {problem.difficulty}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500">{problem.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : selectedProblem ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-semibold text-gray-900">{selectedProblem.title}</h2>
                  <span className={`text-xs px-2 py-1 rounded-full mt-1 inline-block ${getDifficultyColor(selectedProblem.difficulty)}`}>
                    {selectedProblem.difficulty}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={copyCode}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                    title="Copy code"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setUserCode("")}
                    className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg"
                    title="Clear"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={runCode}
                    disabled={isRunning}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    Run
                  </button>
                  <button
                    onClick={saveSession}
                    disabled={isSaving || !userCode.trim()}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    Save
                  </button>
                </div>
              </div>

              <div className="flex-1 bg-gray-900 rounded-xl p-4 overflow-auto">
                <pre className="text-gray-100 font-mono text-sm whitespace-pre-wrap">
                  <textarea
                    value={userCode}
                    onChange={(e) => setUserCode(e.target.value)}
                    className="w-full h-full bg-transparent text-gray-100 font-mono text-sm resize-none focus:outline-none min-h-[400px]"
                    placeholder="Write your solution here..."
                  />
                </pre>
              </div>

              <div className="mt-4 bg-white border rounded-xl p-4">
                <h3 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-yellow-500" />
                  Hint
                </h3>
                <p className="text-sm text-gray-600">
                  Think about using a hash map to store values you've seen while iterating through the array.
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <Terminal className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <p className="text-lg font-medium">No problem selected</p>
                <p className="text-sm text-gray-400 mt-1">Select a problem to start coding</p>
                <button
                  onClick={() => setShowProblems(true)}
                  className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Browse Problems
                </button>
              </div>
            </div>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="w-80 border-l bg-gray-50 p-4 overflow-y-auto">
            <h3 className="font-semibold text-gray-900 mb-4">Recent Sessions</h3>
            <div className="space-y-3">
              {sessions.slice(0, 10).map((session) => (
                <div
                  key={session.id}
                  className="bg-white border rounded-xl p-3"
                >
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="font-medium text-gray-900 text-sm truncate">
                      {session.problem_title}
                    </h4>
                    {session.solution_code ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <Clock className="w-4 h-4 text-gray-400" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    <span className="capitalize">{session.language}</span>
                    <span>•</span>
                    <span>{new Date(session.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
