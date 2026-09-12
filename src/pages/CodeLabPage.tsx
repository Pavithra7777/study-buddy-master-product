import { useState, useEffect } from "react";
import { Code, Play, CheckCircle, XCircle, Clock, Lightbulb, Save, AlertCircle, Check, RotateCcw, Link2, Loader2, Copy, ChevronDown, Terminal, Plus, Edit3 } from "lucide-react";
import { getCodingSessions, createCodingSession, updateCodingSolution, updateCodingSession, recordStudyActivity } from "../lib/db";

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
  platform?: string;
}

interface TestResult {
  input: string;
  expected: string;
  actual?: string;
  passed: boolean;
  error?: string;
}

const platforms = [
  { id: "leetcode", name: "LeetCode", color: "#FFA116" },
  { id: "hackerrank", name: "HackerRank", color: "#00EA64" },
  { id: "codechef", name: "CodeChef", color: "#5B4638" },
  { id: "codeforces", name: "Codeforces", color: "#0099FF" },
  { id: "geeksforgeeks", name: "GeeksforGeeks", color: "#00A863" },
  { id: "atcoder", name: "AtCoder", color: "#000000" },
  { id: "other", name: "Other", color: "#6366F1" },
];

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
  python: `# Solution\n\nclass Solution:\n    def solve(self, ...):\n        pass\n`,
  javascript: `// Solution\n\nfunction solve(...) {\n  \n}\n`,
  java: `// Solution\n\nclass Solution {\n    public void solve() {\n        \n    }\n}\n`,
  cpp: `// Solution\n\n#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    \n    return 0;\n}\n`,
  c: `// Solution\n\n#include <stdio.h>\n\nint main() {\n    \n    return 0;\n}\n`,
  go: `// Solution\n\npackage main\n\nimport "fmt"\n\nfunc solve() {\n    \n}\n\nfunc main() {\n    solve()\n}\n`,
  rust: `// Solution\n\nfn solve() {\n    \n}\n\nfn main() {\n    solve()\n}\n`,
  sql: `-- Solution\n\nSELECT \nFROM \nWHERE \n`,
};

export default function CodeLabPage() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [selectedProblem, setSelectedProblem] = useState<Problem | null>(null);
  const [code, setCode] = useState("");
  const [output, setOutput] = useState<TestResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<"solve" | "history">("solve");
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [showConsole, setShowConsole] = useState(false);
  const [showExamples, setShowExamples] = useState(true);
  const [showManualForm, setShowManualForm] = useState(false);
  const [editingSession, setEditingSession] = useState<any>(null);
  const [showEditForm, setShowEditForm] = useState(false);
  const [showImportMenu, setShowImportMenu] = useState(false);
  
  // Manual form state
  const [manualTitle, setManualTitle] = useState("");
  const [manualDescription, setManualDescription] = useState("");
  const [manualDifficulty, setManualDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [manualExamples, setManualExamples] = useState([{ input: "", output: "" }]);
  const [manualConstraints, setManualConstraints] = useState("");
  const [manualPlatform, setManualPlatform] = useState("other");
  const [manualUrl, setManualUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{type: "success" | "error", message: string} | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      const data = await getCodingSessions();
      setSessions(data);
    } catch (error) {
      console.warn("Failed to load sessions:", error);
    }
  };



  const handleManualSubmit = async () => {
    if (!manualTitle.trim()) {
      setNotification({ type: "error", message: "Please enter a problem title" });
      return;
    }
    
    setIsSaving(true);
    setNotification(null);
    try {
      const problem: Problem = {
        title: manualTitle.trim(),
        description: manualDescription.trim(),
        difficulty: manualDifficulty,
        examples: manualExamples.filter(e => e.input || e.output),
        constraints: manualConstraints.split("\n").filter(c => c.trim()),
        language: "python",
        approach: "",
        platform: manualPlatform,
        problem_url: manualUrl || undefined,
      };

      const session = await createCodingSession(
        problem.title,
        problem.description,
        problem.language,
        problem.approach || "",
        problem.difficulty,
        problem.problem_url,
        problem.platform
      );

      if (session) {
        setNotification({ type: "success", message: "Problem created successfully!" });
        setSelectedProblem({ ...problem, id: session.id });
        setCode(starterCode.python);
        setOutput([]);
        setConsoleOutput([]);
        setShowManualForm(false);
        setManualTitle("");
        setManualDescription("");
        setManualExamples([{ input: "", output: "" }]);
        setManualConstraints("");
        setManualUrl("");
        loadSessions();
        // Track coding practice for Progress page
        try {
          await recordStudyActivity(15, 1, 0);
        } catch (trackError) {
          console.warn("Failed to track activity:", trackError);
        }
        setActiveTab("solve");
      } else {
        setNotification({ type: "error", message: "Failed to create problem. Please try again." });
      }
    } catch (error) {
      console.error("Failed to create problem:", error);
      setNotification({ type: "error", message: "Failed to create problem. Please try again." });
    }
    setIsSaving(false);
  };

  const handleEditSubmit = async () => {
    if (!manualTitle.trim() || !editingSession) {
      setNotification({ type: "error", message: "Please enter a problem title" });
      return;
    }
    
    setIsSaving(true);
    setNotification(null);
    try {
      const updated = await updateCodingSession(
        editingSession.id,
        manualTitle.trim(),
        manualDescription.trim(),
        manualDifficulty,
        manualPlatform,
        manualUrl || undefined
      );

      if (updated) {
        setNotification({ type: "success", message: "Problem updated successfully!" });
        
        // Update selected problem if it was the one being edited
        if (selectedProblem?.id === editingSession.id) {
          setSelectedProblem({
            ...selectedProblem,
            title: manualTitle.trim(),
            description: manualDescription.trim(),
            difficulty: manualDifficulty,
            platform: manualPlatform,
            problem_url: manualUrl || undefined
          });
        }
        
        setShowEditForm(false);
        setEditingSession(null);
        setManualTitle("");
        setManualDescription("");
        setManualUrl("");
        setManualPlatform("other");
        setManualDifficulty("medium");
        loadSessions();
      } else {
        setNotification({ type: "error", message: "Failed to update problem. Please try again." });
      }
    } catch (error) {
      console.error("Failed to update problem:", error);
      setNotification({ type: "error", message: "Failed to update problem. Please try again." });
    }
    setIsSaving(false);
  };

  const openEditForm = (session: any) => {
    setEditingSession(session);
    setManualTitle(session.problem_title || "");
    setManualDescription(session.problem_description || "");
    setManualUrl(session.problem_url || "");
    setManualPlatform(session.platform || "other");
    setManualDifficulty(session.difficulty || "medium");
    setShowEditForm(true);
  };
  };

  const handleImportFromUrl = async () => {
    const url = prompt("Paste problem URL from LeetCode, HackerRank, CodeChef, Codeforces, GeeksforGeeks, or AtCoder:");
    if (!url) return;

    let platform = "other";
    let slug = "";
    
    if (url.includes("leetcode.com/problems/")) {
      platform = "leetcode";
      const match = url.match(/leetcode\.com\/problems\/([^\/\?]+)/i);
      slug = match ? match[1] : "";
    } else if (url.includes("hackerrank.com/challenges/")) {
      platform = "hackerrank";
      const match = url.match(/hackerrank\.com\/challenges\/([^\/\?]+)/i);
      slug = match ? match[1] : "";
    } else if (url.includes("codechef.com/problems/")) {
      platform = "codechef";
      const match = url.match(/codechef\.com\/problems\/([^\/\?]+)/i);
      slug = match ? match[1] : "";
    } else if (url.includes("codeforces.com/problemset/problem/")) {
      platform = "codeforces";
      const match = url.match(/codeforces\.com\/problemset\/problem\/(\d+)\/([A-Z])/i);
      slug = match ? `${match[1]}${match[2]}` : "";
    } else if (url.includes("geeksforgeeks.org/problem.php")) {
      platform = "geeksforgeeks";
      slug = url.split("/").pop() || "";
    } else if (url.includes("atcoder.jp/problems/")) {
      platform = "atcoder";
      const match = url.match(/atcoder\.jp\/problems\/([^\/\?]+)/i);
      slug = match ? match[1] : "";
    }

    if (slug) {
      const title = slug.replace(/-/g, " ").replace(/_/g, " ");
      setManualTitle(title.charAt(0).toUpperCase() + title.slice(1));
      setManualPlatform(platform);
      setManualUrl(url);
      setShowManualForm(true);
    } else {
      alert("Could not detect problem from URL. You can manually enter the details.");
      setShowManualForm(true);
    }
  };

  const runCode = () => {
    if (!code.trim()) return;
    setIsRunning(true);
    setOutput([]);
    setConsoleOutput([]);
    
    const logs: string[] = [];
    
    try {
      logs.push("Running code...");
      logs.push("");
      if (code.includes("print(")) {
        const printMatches = code.match(/print\((.*?)\)/g);
        if (printMatches) {
          printMatches.forEach(match => {
            const content = match.replace(/print\(/, "").replace(/\)$/, "");
            logs.push(`> ${content}`);
            logs.push("");
          });
        }
      }
      logs.push("Code executed (simulated).");
      logs.push("Note: Connect to a code execution API for real running.");
    } catch (error: any) {
      logs.push(`Error: ${error.message}`);
    }
    
    setConsoleOutput(logs);
    setShowConsole(true);
    setIsRunning(false);
  };

  const saveSolution = async () => {
    if (!selectedProblem) return;
    try {
      await updateCodingSolution(selectedProblem.id || "", code, "");
    } catch (error) {
      console.warn("Failed to save:", error);
    }
  };

  const selectSession = (session: any) => {
    const problem: Problem = {
      id: session.id,
      title: session.problem_title,
      description: session.problem_description,
      difficulty: session.difficulty as "easy" | "medium" | "hard",
      language: session.language,
      approach: session.user_approach,
      solution_code: session.solution_code,
      problem_url: session.problem_url,
    };
    setSelectedProblem(problem);
    setCode(session.solution_code || starterCode[session.language] || starterCode.python);
    setOutput([]);
    setConsoleOutput([]);
    setActiveTab("solve");
  };

  const resetCode = () => {
    const lang = selectedProblem?.language || "python";
    setCode(starterCode[lang] || starterCode.python);
  };

  const addExample = () => {
    setManualExamples([...manualExamples, { input: "", output: "" }]);
  };

  const removeExample = (index: number) => {
    setManualExamples(manualExamples.filter((_, i) => i !== index));
  };

  const updateExample = (index: number, field: "input" | "output", value: string) => {
    const updated = [...manualExamples];
    updated[index][field] = value;
    setManualExamples(updated);
  };

  const getPlatformColor = (platform?: string) => {
    const p = platforms.find(pl => pl.id === platform);
    return p?.color || "#6366F1";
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
              <p className="text-sm text-gray-500">Practice coding problems</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowManualForm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              New Problem
            </button>
            <div className="relative">
              <button
                onClick={() => setShowImportMenu(!showImportMenu)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors text-sm"
              >
                <Link2 className="w-4 h-4" />
                Import
              </button>
              {showImportMenu && (
                <div className="absolute right-0 top-12 w-64 bg-white rounded-xl border shadow-lg z-50 p-2">
                  <p className="text-xs text-gray-500 px-3 py-2">Import from URL</p>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">LeetCode</button>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">HackerRank</button>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">CodeChef</button>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">Codeforces</button>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">GeeksforGeeks</button>
                  <button onClick={() => { setShowImportMenu(false); handleImportFromUrl(); }} className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 rounded-lg">AtCoder</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {showManualForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Add New Problem</h2>
              <p className="text-sm text-gray-500 mt-1">Enter problem details or import from a URL</p>
            </div>
            
            {notification && (
              <div className={`mx-6 mt-4 p-3 rounded-xl flex items-center gap-2 text-sm ${notification.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                {notification.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {notification.message}
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Problem Title *</label>
                  <input type="text" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="e.g., Two Sum" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
                  <select value={manualPlatform} onChange={(e) => setManualPlatform(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    {platforms.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Problem URL (optional)</label>
                <input type="text" value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={manualDescription} onChange={(e) => setManualDescription(e.target.value)} placeholder="Problem description..." rows={4} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                <div className="flex gap-2">
                  {(["easy", "medium", "hard"] as const).map(d => (
                    <button key={d} onClick={() => setManualDifficulty(d)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${manualDifficulty === d ? (d === "easy" ? "bg-green-100 text-green-700" : d === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700") : "bg-gray-100 text-gray-600"}`}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Examples</label>
                {manualExamples.map((example, index) => (
                  <div key={index} className="flex gap-2 mb-2">
                    <input type="text" value={example.input} onChange={(e) => updateExample(index, "input", e.target.value)} placeholder="Input" className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    <input type="text" value={example.output} onChange={(e) => updateExample(index, "output", e.target.value)} placeholder="Output" className="flex-1 px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    {manualExamples.length > 1 && (<button onClick={() => removeExample(index)} className="px-3 py-2 text-red-500 hover:bg-red-50 rounded-xl">×</button>)}
                  </div>
                ))}
                <button onClick={addExample} className="text-sm text-indigo-600 hover:text-indigo-700">+ Add Example</button>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Constraints (one per line)</label>
                <textarea value={manualConstraints} onChange={(e) => setManualConstraints(e.target.value)} placeholder="- 1 <= n <= 10^5" rows={3} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none font-mono" />
              </div>
            </div>
            
            <div className="p-6 border-t bg-gray-50 flex justify-end gap-3">
              <button onClick={() => setShowManualForm(false)} className="px-4 py-2 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors text-sm">Cancel</button>
              <button onClick={handleManualSubmit} disabled={!manualTitle.trim() || isSaving} className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors text-sm flex items-center gap-2">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {isSaving ? "Creating..." : "Create Problem"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showEditForm && editingSession && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">Edit Problem</h2>
              <p className="text-sm text-gray-500 mt-1">Update problem details</p>
            </div>
            
            {notification && (
              <div className={`mx-6 mt-4 p-3 rounded-xl flex items-center gap-2 text-sm ${notification.type === "success" ? "bg-green-50 text-green-700 border border-green-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                {notification.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {notification.message}
              </div>
            )}
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Problem Title *</label>
                  <input type="text" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} placeholder="e.g., Two Sum" className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
                  <select value={manualPlatform} onChange={(e) => setManualPlatform(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    {platforms.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Problem URL (optional)</label>
                <input type="text" value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea value={manualDescription} onChange={(e) => setManualDescription(e.target.value)} placeholder="Problem description..." rows={4} className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                <div className="flex gap-2">
                  {(["easy", "medium", "hard"] as const).map(d => (
                    <button key={d} onClick={() => setManualDifficulty(d)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${manualDifficulty === d ? (d === "easy" ? "bg-green-100 text-green-700" : d === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700") : "bg-gray-100 text-gray-600"}`}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t bg-gray-50 flex justify-end gap-3">
              <button onClick={() => { setShowEditForm(false); setEditingSession(null); setManualTitle(""); setManualDescription(""); setManualUrl(""); setManualPlatform("other"); setManualDifficulty("medium"); }} className="px-4 py-2 text-gray-700 font-medium rounded-xl hover:bg-gray-200 transition-colors text-sm">Cancel</button>
              <button onClick={handleEditSubmit} disabled={!manualTitle.trim() || isSaving} className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors text-sm flex items-center gap-2">
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden flex">
        <div className="w-80 border-r bg-white flex flex-col">
          <div className="p-4 border-b">
            <div className="flex gap-2">
              <button onClick={() => setActiveTab("solve")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === "solve" ? "bg-indigo-100 text-indigo-700" : "text-gray-600 hover:bg-gray-100"}`}>Practice</button>
              <button onClick={() => setActiveTab("history")} className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === "history" ? "bg-indigo-100 text-indigo-700" : "text-gray-600 hover:bg-gray-100"}`}>History ({sessions.length})</button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "history" ? (
              <div className="space-y-2">
                {sessions.length === 0 ? (
                  <div className="text-center py-8">
                    <Code className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-500 text-sm">No problems yet</p>
                    <p className="text-xs text-gray-400 mt-1">Create or import a problem</p>
                  </div>
                ) : (
                  sessions.map((session) => (
                    <div key={session.id} className={`w-full p-3 rounded-xl transition-colors flex items-start justify-between gap-2 ${selectedProblem?.id === session.id ? "bg-indigo-50 border border-indigo-200" : "bg-gray-50 hover:bg-gray-100 border border-transparent"}`}>
                      <button onClick={() => selectSession(session)} className="flex-1 text-left">
                        <div className="flex items-start justify-between mb-1">
                          <span className="text-sm font-medium text-gray-900 line-clamp-1">{session.problem_title}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 ${session.difficulty === "easy" ? "bg-green-100 text-green-700" : session.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{session.difficulty}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium" style={{ color: getPlatformColor(session.platform) }}>{platforms.find(p => p.id === session.platform)?.name || "Other"}</span>
                          <span className="text-xs text-gray-400">{session.language}</span>
                        </div>
                      </button>
                      <button onClick={() => openEditForm(session)} className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors flex-shrink-0" title="Edit problem">
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Edit3 className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500 text-sm">Select a problem</p>
                <p className="text-xs text-gray-400 mt-1">or create a new one</p>
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 flex flex-col">
          {selectedProblem ? (
            <>
              <div className="p-4 border-b bg-white">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">{selectedProblem.title}</h2>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${selectedProblem.difficulty === "easy" ? "bg-green-100 text-green-700" : selectedProblem.difficulty === "medium" ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>{selectedProblem.difficulty}</span>
                      <span className="text-xs font-medium" style={{ color: getPlatformColor(selectedProblem.platform) }}>{platforms.find(p => p.id === selectedProblem.platform)?.name || "Other"}</span>
                    </div>
                  </div>
                  <select value={selectedProblem.language} onChange={(e) => { const lang = e.target.value; setSelectedProblem({ ...selectedProblem, language: lang }); if (!code || code === starterCode[selectedProblem.language]) { setCode(starterCode[lang]); } }} className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
                    {languages.map(l => (<option key={l.id} value={l.id}>{l.name}</option>))}
                  </select>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{selectedProblem.description}</p>
              </div>

              <div className="flex border-b bg-white">
                <button onClick={() => setShowExamples(true)} className={`px-4 py-2 text-sm font-medium border-b-2 ${showExamples ? "border-indigo-500 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}>Problem</button>
                <button onClick={() => setShowConsole(true)} className={`px-4 py-2 text-sm font-medium border-b-2 flex items-center gap-1 ${showConsole ? "border-indigo-500 text-indigo-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}><Terminal className="w-3.5 h-3.5" />Console</button>
              </div>

              <div className="flex-1 overflow-hidden flex">
                {showExamples ? (
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    <div><h3 className="text-sm font-semibold text-gray-700 mb-2">Description</h3><p className="text-sm text-gray-600 whitespace-pre-wrap">{selectedProblem.description}</p></div>
                    {selectedProblem.examples && selectedProblem.examples.length > 0 && (
                      <div>
                        <h3 className="text-sm font-semibold text-gray-700 mb-2">Examples</h3>
                        {selectedProblem.examples.map((ex, i) => (
                          <div key={i} className="bg-gray-50 rounded-xl p-3 mb-2">
                            <div className="text-xs text-gray-500 mb-1">Example {i + 1}</div>
                            <div className="space-y-1 text-sm">
                              <div><span className="text-gray-500">Input:</span> <code className="bg-gray-200 px-1 rounded">{ex.input}</code></div>
                              <div><span className="text-gray-500">Output:</span> <code className="bg-gray-200 px-1 rounded">{ex.output}</code></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {selectedProblem.constraints && selectedProblem.constraints.length > 0 && (
                      <div><h3 className="text-sm font-semibold text-gray-700 mb-2">Constraints</h3><ul className="space-y-1">{selectedProblem.constraints.map((c, i) => (<li key={i} className="text-sm text-gray-600">• {c}</li>))}</ul></div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
                    {consoleOutput.length === 0 ? (<div className="text-gray-400">Run your code to see output</div>) : consoleOutput.map((line, i) => (<div key={i} className={line.startsWith(">") ? "text-green-600" : ""}>{line}</div>))}
                  </div>
                )}
                
                <div className="w-1/2 border-l flex flex-col">
                  <div className="flex items-center justify-between px-4 py-2 bg-gray-100 border-b">
                    <span className="text-xs text-gray-500">{languages.find(l => l.id === selectedProblem.language)?.name}</span>
                    <div className="flex items-center gap-1">
                      <button onClick={resetCode} className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded" title="Reset"><RotateCcw className="w-4 h-4" /></button>
                      <button onClick={() => navigator.clipboard.writeText(code)} className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded" title="Copy"><Copy className="w-4 h-4" /></button>
                    </div>
                  </div>
                  <textarea value={code} onChange={(e) => setCode(e.target.value)} className="flex-1 p-4 font-mono text-sm bg-[#1e1e1e] text-gray-100 resize-none focus:outline-none" spellCheck={false} />
                  <div className="flex gap-2 p-3 bg-gray-100 border-t">
                    <button onClick={runCode} disabled={isRunning} className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2 text-sm">
                      {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}Run
                    </button>
                    <button onClick={saveSolution} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors flex items-center gap-2 text-sm">
                      <Save className="w-4 h-4" />Save
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center bg-gray-50">
              <div className="text-center">
                <Code className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No problem selected</h3>
                <p className="text-gray-500 mb-4">Create a new problem or import from a platform</p>
                <div className="flex gap-2 justify-center">
                  <button onClick={() => setShowManualForm(true)} className="px-4 py-2 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors text-sm"><Plus className="w-4 h-4 inline mr-1" />New Problem</button>
                  <button onClick={handleImportFromUrl} className="px-4 py-2 bg-white border border-gray-200 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors text-sm"><Link2 className="w-4 h-4 inline mr-1" />Import from URL</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
