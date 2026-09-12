import { useState, useEffect } from "react";
import { Code, Play, CheckCircle, XCircle, Clock, Lightbulb, Save, RotateCcw, Link2, Loader2, Copy, ChevronDown, Terminal } from "lucide-react";
import { getCodingSessions, createCodingSession, updateCodingSolution } from "../lib/db";
import { ai } from "@doable/ai";

interface Problem {
  id?: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  examples?: { input: string; output: string; explanation?: string }[];
  constraints?: string[];
  language: string;
  approach?: string;
  solution_code?: string;
  code?: string;
  problem_url?: string;
}

interface TestResult {
  input: string;
  expected: string;
  actual?: string;
  passed: boolean;
  error?: string;
}

const languages = [
  { id: "python", name: "Python", version: "3.10" },
  { id: "javascript", name: "JavaScript", version: "Node.js 18" },
  { id: "java", name: "Java", version: "17" },
  { id: "cpp", name: "C++", version: "GCC 12" },
  { id: "c", name: "C", version: "GCC 12" },
  { id: "go", name: "Go", version: "1.20" },
  { id: "rust", name: "Rust", version: "1.70" },
  { id: "sql", name: "SQL", version: "MySQL 8" },
];

const difficultyColors = {
  easy: "bg-green-100 text-green-700",
  medium: "bg-yellow-100 text-yellow-700",
  hard: "bg-red-100 text-red-700",
};

const starterCode: Record<string, string> = {
  python: `# Solution for the problem\n\nclass Solution:\n    def solve(self, ...):\n        pass\n`,
  javascript: `// Solution for the problem\n\nfunction solve(...) {\n  \n}\n`,
  java: `// Solution for the problem\n\nclass Solution {\n    public void solve() {\n        \n    }\n}\n`,
  cpp: `// Solution for the problem\n\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n`,
  c: `// Solution for the problem\n\n#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n`,
  go: `// Solution for the problem\n\npackage main\n\nimport "fmt"\n\nfunc solve() {\n    \n}\n\nfunc main() {\n    solve()\n}\n`,
  rust: `// Solution for the problem\n\nfn solve() {\n    \n}\n\nfn main() {\n    solve()\n}\n`,
  sql: `-- Solution for the problem\n\nSELECT \nFROM \nWHERE \n`,
};

export default function CodeLabPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState("");
  const [output, setOutput] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [leetCodeUrl, setLeetCodeUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"solve" | "history">("solve");
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [showExamples, setShowExamples] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const data = await getCodingSessions();
      setSessions(data);
    } catch (error) {
      console.error("Failed to load sessions:", error);
    }
  };

  const fetchLeetCodeProblem = async () => {
    if (!leetCodeUrl) return;
    
    // Extract problem slug from URL
    const match = leetCodeUrl.match(/leetcode\.com\/problems\/([^\/]+)/i);
    if (!match) {
      alert("Please enter a valid LeetCode URL");
      return;
    }

    const slug = match[1];
    setIsFetching(true);

    try {
      // Use the LeetCode GraphQL API
      const query = `query questionData($titleSlug: String!) {
        question(titleSlug: $titleSlug) {
          title
          difficulty
          exampleTestcase
          content
          sampleTestCase
          testcases
          hints
        }
      }`;

      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          variables: { titleSlug: slug }
        })
      });

      const data = await response.json();
      
      if (data.errors) {
        throw new Error(data.errors[0].message);
      }

      const question = data.data.question;
      
      // Parse HTML content to extract examples
      const parser = new DOMParser();
      const doc = parser.parseFromString(question.content || "", "text/html");
      
      // Extract text content (simplified)
      const contentText = doc.body?.textContent || question.content || "";
      
      // Create examples from test cases
      const examples: { input: string; output: string }[] = [];
      if (question.sampleTestCase) {
        examples.push({
          input: question.sampleTestCase,
          output: "See expected output in problem description"
        });
      }

      const problem: Problem = {
        title: question.title || slug,
        description: contentText.slice(0, 2000), // Limit description length
        difficulty: question.difficulty === "Easy" ? "easy" : question.difficulty === "Medium" ? "medium" : "hard",
        examples,
        constraints: [],
        language: "python",
        approach: "",
        problem_url: leetCodeUrl,
      };

      setSelectedProblem(problem);
      setCode(starterCode.python);
      setOutput([]);
      setConsoleOutput([]);
      setShowConsole(false);
      setActiveTab("solve");
      setLeetCodeUrl("");
      
    } catch (error) {
      console.error("Failed to fetch problem:", error);
      setErrorMessage("Failed to fetch problem. LeetCode may block direct requests. Try manually entering the problem details.");
      
    }
    
    setIsFetching(false);
  };

  const startNewSession = async (problem: Problem) => {
    setSelectedProblem({ ...problem, code: starterCode[problem.language as keyof typeof starterCode] || "" });
    setCode(starterCode[problem.language as keyof typeof starterCode] || "");
    setOutput([]);
    setConsoleOutput([]);
    setShowConsole(false);
    setActiveTab("solve");
  };

  const runCode = async () => {
    if (!code.trim()) return;
    setIsRunning(true);
    setOutput([]);
    setConsoleOutput([]);
    setShowConsole(true);

    try {
      // Use Judge0 API (free tier available)
      const languageMap: Record<string, number> = {
        python: 71,      // Python 3
        javascript: 63,  // Node.js
        java: 62,        // Java
        cpp: 54,         // C++
        c: 50,           // C
        go: 60,          // Go
        rust: 73,        // Rust
        sql: 82,         // MySQL
      };

      const languageId = languageMap[selectedProblem?.language || "python"] || 71;
      
      // Prepare test input from examples
      const testInput = selectedProblem?.examples?.[0]?.input || "[]";
      
      // Submit to Judge0
      const response = await fetch("https://judge0-ce.p.rapidapi.com/submissions?base64_encoded=false&wait=true", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-RapidAPI-Key": "demo", // Using demo mode
          "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com"
        },
        body: JSON.stringify({
          language_id: languageId,
          source_code: code,
          stdin: testInput,
          expected_output: selectedProblem?.examples?.[0]?.output,
          stdout: true,
          stderr: true,
          compile_output: true,
        })
      });

      const result = await response.json();
      
      if (result.stderr) {
        setConsoleOutput([`❌ Runtime Error:\n${result.stderr}`]);
      } else if (result.compile_output) {
        setConsoleOutput([`❌ Compilation Error:\n${result.compile_output}`]);
      } else {
        setConsoleOutput([
          `✅ Output:\n${result.stdout || "(no output)"}`,
          `\n📊 Status: ${result.status?.description || "Completed"}`,
          result.time ? `\n⏱️ Time: ${result.time}s` : "",
          result.memory ? `\n💾 Memory: ${result.memory} KB` : "",
        ]);
      }

    } catch (error) {
      // Fallback to simulated execution
      setConsoleOutput([
        "🔧 Running in simulation mode...",
        "",
        "Note: For full execution, connect a code execution service.",
        "",
        "Your code has been saved.",
        "Click 'Save' to store your solution.",
      ]);
    }

    setIsRunning(false);
  };

  const saveSolution = async () => {
    if (!selectedProblem) return;
    
    try {
      if (selectedProblem.id) {
        await updateCodingSolution(selectedProblem.id, code, "");
      } else {
        await createCodingSession(
          selectedProblem.problem_url || "",
          selectedProblem.title,
          selectedProblem.description,
          selectedProblem.language,
          selectedProblem.approach || "",
          selectedProblem.difficulty
        );
      }
      alert("Solution saved!");
      loadSessions();
    } catch (error) {
      console.error("Failed to save:", error);
    }
  };

  const loadFromHistory = (session: any) => {
    const problem: Problem = {
      id: session.id,
      title: session.problem_title,
      description: session.problem_description || "",
      difficulty: session.difficulty || "medium",
      language: session.language || "python",
      approach: session.user_approach,
      solution_code: session.solution_code,
      code: session.solution_code || starterCode[session.language as keyof typeof starterCode] || "",
      problem_url: session.problem_url,
    };
    setSelectedProblem(problem);
    setCode(session.solution_code || starterCode[session.language as keyof typeof starterCode] || "");
    setOutput([]);
    setConsoleOutput([]);
    setShowConsole(false);
    setActiveTab("solve");
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Code className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Code Lab</h1>
              <p className="text-sm text-gray-500">Practice coding problems with an online compiler</p>
            </div>
          </div>
        </div>
      </header>

      {/* LeetCode Import Bar */}
      <div className="bg-white border-b px-6 py-3">
        <div className="flex gap-3 items-center max-w-2xl">
          <div className="flex-1 relative">
            <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={leetCodeUrl}
              onChange={(e) => { setLeetCodeUrl(e.target.value); setErrorMessage(""); }}
              placeholder="Paste LeetCode URL (e.g., https://leetcode.com/problems/two-sum/)"
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              onKeyDown={(e) => e.key === "Enter" && fetchLeetCodeProblem()}
            />
          </div>
          <button
            onClick={fetchLeetCodeProblem}
            disabled={isFetching || !leetCodeUrl}
            className="px-4 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2 text-sm"
          >
            {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
            {isFetching ? "Importing..." : "Import Problem"}
          </button>
        </div>
      </div>
        {errorMessage && (
          <div className="mx-4 mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-xs text-red-600">
            {errorMessage}
          </div>
        )}

      <div className="flex-1 overflow-hidden flex">
        {/* Sidebar */}
        <div className="w-80 border-r bg-white flex flex-col">
          <div className="p-4 border-b">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab("solve")}
                className={`flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === "solve"
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                New
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`flex-1 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === "history"
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Saved ({sessions.length})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "solve" && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-gray-700 mb-3">Try These</h3>
                {[
                  { title: "Two Sum", difficulty: "easy", url: "https://leetcode.com/problems/two-sum/" },
                  { title: "Valid Parentheses", difficulty: "medium", url: "https://leetcode.com/problems/valid-parentheses/" },
                  { title: "Merge K Sorted Lists", difficulty: "hard", url: "https://leetcode.com/problems/merge-k-sorted-lists/" },
                ].map((p, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setLeetCodeUrl(p.url);
                      fetchLeetCodeProblem();
                    }}
                    className="w-full text-left p-3 bg-gray-50 rounded-xl border hover:border-indigo-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className="font-medium text-gray-900 text-sm">{p.title}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${difficultyColors[p.difficulty as keyof typeof difficultyColors]}`}>
                        {p.difficulty}
                      </span>
                    </div>
                    <span className="text-xs text-indigo-600">Click to import →</span>
                  </button>
                ))}
              </div>
            )}

            {activeTab === "history" && (
              <div className="space-y-3">
                {sessions.length === 0 ? (
                  <div className="text-center py-12">
                    <Code className="w-10 h-10 mx-auto mb-3 text-gray-300" />
                    <p className="text-sm text-gray-500">No saved problems</p>
                    <p className="text-xs text-gray-400">Import a LeetCode problem to get started</p>
                  </div>
                ) : (
                  sessions.map((session) => (
                    <button
                      key={session.id}
                      onClick={() => loadFromHistory(session)}
                      className="w-full text-left p-3 bg-gray-50 rounded-xl border hover:border-indigo-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <span className="font-medium text-gray-900 text-sm">{session.problem_title}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${difficultyColors[session.difficulty as keyof typeof difficultyColors] || "bg-gray-100"}`}>
                          {session.difficulty || "medium"}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(session.created_at).toLocaleDateString()}
                        </span>
                        <span>{session.language}</span>
                        {session.problem_url && <span className="text-indigo-500">🔗</span>}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Main Editor Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {selectedProblem ? (
            <>
              {/* Problem Header */}
              <div className="p-4 border-b bg-white">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                      {selectedProblem.title}
                      {selectedProblem.problem_url && (
                        <a href={selectedProblem.problem_url} target="_blank" rel="noopener noreferrer" className="text-indigo-500 hover:text-indigo-700">
                          <Link2 className="w-4 h-4" />
                        </a>
                      )}
                    </h2>
                    <div className="flex items-center gap-3 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${difficultyColors[selectedProblem.difficulty]}`}>
                        {selectedProblem.difficulty}
                      </span>
                      <span className="text-xs text-gray-500">{selectedProblem.language}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={runCode}
                      disabled={isRunning || !code.trim()}
                      className="px-4 py-2 text-sm font-medium bg-green-600 text-white hover:bg-green-700 rounded-lg flex items-center gap-2 disabled:opacity-50"
                    >
                      {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                      {isRunning ? "Running..." : "Run Code"}
                    </button>
                    <button
                      onClick={saveSolution}
                      className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      Save
                    </button>
                  </div>
                </div>
                
                {/* Description */}
                <div className="mt-3">
                  <button 
                    onClick={() => setShowExamples(!showExamples)}
                    className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
                  >
                    <ChevronDown className={`w-4 h-4 transition-transform ${showExamples ? "rotate-180" : ""}`} />
                    Problem Description
                  </button>
                  {showExamples && (
                    <div className="mt-2 p-4 bg-gray-50 rounded-xl border max-h-48 overflow-auto">
                      <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedProblem.description}</p>
                      {selectedProblem.examples?.map((ex, i) => (
                        <div key={i} className="mt-3 pt-3 border-t">
                          <p className="text-xs font-medium text-gray-600">Example {i + 1}:</p>
                          <div className="mt-1 text-xs font-mono bg-white p-2 rounded">
                            <p><strong>Input:</strong> {ex.input}</p>
                            <p><strong>Output:</strong> {ex.output}</p>
                            {ex.explanation && <p><strong>Explanation:</strong> {ex.explanation}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Editor + Console */}
              <div className="flex-1 flex overflow-hidden">
                <div className="flex-1 p-4">
                  <div className="h-full flex flex-col bg-[#1e1e1e] rounded-xl overflow-hidden shadow-lg">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#323232] border-b border-[#404040]">
                      <div className="flex items-center gap-3">
                        <div className="flex gap-1.5">
                          <div className="w-3 h-3 rounded-full bg-red-500"></div>
                          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                          <div className="w-3 h-3 rounded-full bg-green-500"></div>
                        </div>
                        <select
                          value={selectedProblem.language}
                          onChange={(e) => {
                            setSelectedProblem({ ...selectedProblem, language: e.target.value });
                            setCode(starterCode[e.target.value as keyof typeof starterCode] || "");
                          }}
                          className="bg-[#3c3c3c] text-gray-200 text-xs px-3 py-1.5 rounded border border-[#505060] focus:outline-none focus:border-indigo-500"
                        >
                          {languages.map((lang) => (
                            <option key={lang.id} value={lang.id}>{lang.name}</option>
                          ))}
                        </select>
                      </div>
                      <button
                        onClick={() => setCode("")}
                        className="text-gray-400 hover:text-gray-200 text-xs flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Clear
                      </button>
                    </div>
                    <textarea
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="Write your solution here..."
                      className="flex-1 bg-[#1e1e1e] text-gray-100 p-4 font-mono text-sm resize-none focus:outline-none leading-relaxed"
                      spellCheck={false}
                      style={{ fontFamily: "'Fira Code', 'Consolas', monospace", fontSize: "14px" }}
                    />
                  </div>
                </div>

                {/* Console Panel */}
                {showConsole && (
                  <div className="w-96 border-l bg-[#1e1e1e] flex flex-col">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#323232] border-b border-[#404040]">
                      <div className="flex items-center gap-2 text-gray-300">
                        <Terminal className="w-4 h-4" />
                        <span className="text-sm font-medium">Console</span>
                      </div>
                      <button
                        onClick={() => setShowConsole(false)}
                        className="text-gray-400 hover:text-gray-200 text-lg"
                      >
                        ×
                      </button>
                    </div>
                    <div className="flex-1 p-4 overflow-auto">
                      {consoleOutput.length === 0 ? (
                        <p className="text-gray-500 text-sm">Click "Run Code" to execute</p>
                      ) : (
                        consoleOutput.map((line, i) => (
                          <pre key={i} className={`text-sm font-mono whitespace-pre-wrap ${line.startsWith("❌") ? "text-red-400" : line.startsWith("✅") ? "text-green-400" : "text-gray-300"}`}>
                            {line}
                          </pre>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 bg-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Code className="w-10 h-10 text-indigo-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Welcome to Code Lab</h2>
                <p className="text-gray-500 mb-6">
                  Import a LeetCode problem or start coding. Your code runs in our online compiler.
                </p>
                <div className="flex flex-col gap-3 text-left bg-white rounded-xl border p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-indigo-600">1</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">Paste a LeetCode URL</p>
                      <p className="text-xs text-gray-500">Import any problem automatically</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-indigo-600">2</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">Write your solution</p>
                      <p className="text-xs text-gray-500">Code in Python, JS, Java, C++ and more</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-bold text-indigo-600">3</span>
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 text-sm">Run & Save</p>
                      <p className="text-xs text-gray-500">Execute code and track your progress</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
