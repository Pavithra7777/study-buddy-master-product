import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, useLocation } from 'react-router-dom';
import { Plus, Play, Trash2, X, Copy, Check, BookOpen, Clock, BarChart2, ChevronRight, Menu, Settings, Home, GraduationCap, FileText, Code, Send, Moon, Sun, TrendingUp, Brain, Target, Edit3, Save, RefreshCw, Folder, ExternalLink } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { db } from '@doable/data';
import { getDaysDiff, formatDate, getDifficultyColor, getStatusColor } from '../lib/utils';

interface Language {
  id: string;
  name: string;
  monaco: string;
}

interface Platform {
  id: string;
  name: string;
  color: string;
}

const languages: Language[] = [
  { id: 'javascript', name: 'JavaScript', monaco: 'javascript' },
  { id: 'typescript', name: 'TypeScript', monaco: 'typescript' },
  { id: 'python', name: 'Python', monaco: 'python' },
  { id: 'java', name: 'Java', monaco: 'java' },
  { id: 'cpp', name: 'C++', monaco: 'cpp' },
  { id: 'go', name: 'Go', monaco: 'go' },
  { id: 'rust', name: 'Rust', monaco: 'rust' },
];

const platforms: Platform[] = [
  { id: 'leetcode', name: 'LeetCode', color: '#FFA116' },
  { id: 'hackerrank', name: 'HackerRank', color: '#00EA64' },
  { id: 'codechef', name: 'CodeChef', color: '#5B4638' },
  { id: 'codeforces', name: 'Codeforces', color: '#1A8CD8' },
  { id: 'geeksforgeeks', name: 'GeeksforGeeks', color: '#2F8D46' },
  { id: 'atcoder', name: 'AtCoder', color: '#000000' },
  { id: 'other', name: 'Other', color: '#6B7280' },
];

const getPlatformColor = (platform: string) => {
  const p = platforms.find(pl => pl.id === platform);
  return p?.color || '#6B7280';
};

const starterCode: Record<string, string> = {
  javascript: `// Write your JavaScript solution here
function solution() {
    
}
`,
  typescript: `// Write your TypeScript solution here
function solution(): void {
    
}
`,
  python: `# Write your Python solution here
def solution():
    pass
`,
  java: `// Write your Java solution here
public class Solution {
    
}
`,
  cpp: `// Write your C++ solution here
#include <bits/stdc++.h>
using namespace std;

int main() {
    
    return 0;
}
`,
  go: `// Write your Go solution here
package main

func main() {
    
}
`,
  rust: `// Write your Rust solution here
fn main() {
    
}
`,
};

export default function CodeLabPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'solve' | 'history'>('solve');
  const [selectedProblem, setSelectedProblem] = useState<any>(null);
  const [code, setCode] = useState(starterCode['javascript']);
  const [output, setOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingSession, setEditingSession] = useState<any>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  
  const [manualTitle, setManualTitle] = useState('');
  const [manualDescription, setManualDescription] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [manualPlatform, setManualPlatform] = useState('other');
  const [manualDifficulty, setManualDifficulty] = useState('medium');
  const [manualLanguage, setManualLanguage] = useState('javascript');
  const [isSaving, setIsSaving] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      const result = await db.query(
        'SELECT * FROM coding_sessions ORDER BY created_at DESC LIMIT 50',
        []
      );
      if (result.ok) {
        setSessions(result.rows);
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const selectSession = (session: any) => {
    setSelectedProblem(session);
    setCode(session.code || starterCode[session.language] || starterCode['javascript']);
    setOutput('');
  };

  const runCode = async () => {
    setIsRunning(true);
    setOutput('Running...');
    
    setTimeout(() => {
      try {
        // eslint-disable-next-line no-new-func
        const func = new Function(code);
        func();
        setOutput('Code executed successfully!');
      } catch (e: any) {
        setOutput(`Error: ${e.message}`);
      }
      setIsRunning(false);
    }, 500);
  };

  const saveSession = async (status: 'attempted' | 'solved') => {
    if (!selectedProblem) return;
    
    try {
      await db.query(
        `INSERT INTO coding_sessions (problem_title, problem_description, problem_url, platform, difficulty, language, code, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          selectedProblem.problem_title || selectedProblem.title,
          selectedProblem.problem_description || '',
          selectedProblem.problem_url || '',
          selectedProblem.platform,
          selectedProblem.difficulty,
          selectedProblem.language,
          code,
          status
        ]
      );
      
      setNotification({ type: 'success', message: `Problem marked as ${status}!` });
      setTimeout(() => setNotification(null), 3000);
      loadSessions();
    } catch (error) {
      console.error('Failed to save session:', error);
    }
  };

  const deleteSession = async (id: string) => {
    if (!confirm('Delete this problem?')) return;
    
    try {
      await db.query('DELETE FROM coding_sessions WHERE id = $1', [id]);
      if (selectedProblem?.id === id) {
        setSelectedProblem(null);
        setCode(starterCode['javascript']);
      }
      loadSessions();
      setNotification({ type: 'success', message: 'Problem deleted' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const handleSaveProblem = async () => {
    if (!manualTitle.trim()) {
      setNotification({ type: 'error', message: 'Please enter a problem title' });
      return;
    }
    
    setIsSaving(true);
    
    try {
      if (editingSession) {
        const result = await db.query(
          `UPDATE coding_sessions SET
            problem_title = $1,
            problem_description = $2,
            problem_url = $3,
            platform = $4,
            difficulty = $5,
            language = $6,
            code = COALESCE($7, code)
          WHERE id = $8`,
          [
            manualTitle,
            manualDescription,
            manualUrl,
            manualPlatform,
            manualDifficulty,
            manualLanguage,
            selectedProblem?.code || null,
            editingSession.id
          ]
        );
        
        if (result.ok) {
          setNotification({ type: 'success', message: 'Problem updated!' });
          setShowEditForm(false);
          setEditingSession(null);
          setManualTitle('');
          setManualDescription('');
          setManualUrl('');
          setManualPlatform('other');
          setManualDifficulty('medium');
          loadSessions();
        } else {
          setNotification({ type: 'error', message: 'Failed to update problem. Please try again.' });
        }
      } else {
        await db.query(
          `INSERT INTO coding_sessions (problem_title, problem_description, problem_url, platform, difficulty, language, code, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 'unsolved')`,
          [
            manualTitle,
            manualDescription,
            manualUrl,
            manualPlatform,
            manualDifficulty,
            manualLanguage,
            starterCode[manualLanguage]
          ]
        );
        
        setNotification({ type: 'success', message: 'Problem created!' });
        setShowEditForm(false);
        setManualTitle('');
        setManualDescription('');
        setManualUrl('');
        setManualPlatform('other');
        setManualDifficulty('medium');
        loadSessions();
      }
    } catch (error) {
      console.error('Failed to save problem:', error);
      setNotification({ type: 'error', message: 'Failed to save problem. Please try again.' });
    }
    setIsSaving(false);
  };

  const openEditForm = (session: any) => {
    setEditingSession(session);
    setManualTitle(session.problem_title || '');
    setManualDescription(session.problem_description || '');
    setManualUrl(session.problem_url || '');
    setManualPlatform(session.platform || 'other');
    setManualDifficulty(session.difficulty || 'medium');
    setShowEditForm(true);
  };

  const handleImportFromUrl = async () => {
    const url = prompt("Paste problem URL from LeetCode, HackerRank, CodeChef, Codeforces, GeeksforGeeks, or AtCoder:");
    if (!url) return;

    let platform = "other";
    let slug = "";

    if (url.includes('leetcode.com')) {
      platform = "leetcode";
      const match = url.match(/leetcode\.com\/problems\/([^\/]+)/);
      if (match) slug = match[1];
    } else if (url.includes('hackerrank.com')) {
      platform = "hackerrank";
      const match = url.match(/hackerrank\.com\/problems\/([^\/]+)/);
      if (match) slug = match[1];
    } else if (url.includes('codechef.com')) {
      platform = "codechef";
      const match = url.match(/codechef\.com\/problems\/([^\/]+)/);
      if (match) slug = match[1];
    } else if (url.includes('codeforces.com')) {
      platform = "codeforces";
      const match = url.match(/codeforces\.com\/problemset\/([^\/]+)/);
      if (match) slug = match[1];
    } else if (url.includes('geeksforgeeks.org')) {
      platform = "geeksforgeeks";
      const match = url.match(/geeksforgeeks\.org\/[^\/]*\/([^\/]+)/);
      if (match) slug = match[1];
    } else if (url.includes('atcoder.jp')) {
      platform = "atcoder";
      const match = url.match(/atcoder\.jp\/tasks\/([^\/]+)/);
      if (match) slug = match[1];
    }

    if (slug) {
      await db.query(
        `INSERT INTO coding_sessions (problem_title, problem_url, platform, difficulty, language, code, status)
         VALUES ($1, $2, $3, 'medium', 'javascript', $4, 'unsolved')`,
        [slug, url, platform, starterCode['javascript']]
      );
      loadSessions();
      setNotification({ type: 'success', message: 'Problem imported!' });
      setTimeout(() => setNotification(null), 3000);
    } else {
      setManualUrl(url);
      setManualPlatform(platform);
      setShowEditForm(true);
    }
  };

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-indigo-600 text-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Code className="w-7 h-7" />
            <h1 className="text-xl font-bold">Code Lab</h1>
          </div>
          <button
            onClick={handleImportFromUrl}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            Import from URL
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Practice Coding Problems</h2>
            <p className="text-gray-500 text-sm mt-1">Track your coding journey and improve your skills</p>
          </div>
          <button
            onClick={() => {
              setEditingSession(null);
              setManualTitle('');
              setManualDescription('');
              setManualUrl('');
              setManualPlatform('other');
              setManualDifficulty('medium');
              setManualLanguage('javascript');
              setShowEditForm(true);
            }}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Problem
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
                <div className="flex items-center gap-2">
                  <select
                    value={selectedProblem?.language || 'javascript'}
                    onChange={(e) => {
                      const lang = e.target.value;
                      setSelectedProblem({ ...selectedProblem, language: lang });
                      if (!code || code === starterCode[selectedProblem?.language || 'javascript']) {
                        setCode(starterCode[lang]);
                      }
                    }}
                    className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {languages.map(l => (
                      <option key={l.id} value={l.id}>{l.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={runCode}
                    disabled={isRunning}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    Run
                  </button>
                </div>
              </div>
              
              <div className="bg-[#1e1e1e] text-white font-mono text-sm p-4 min-h-[400px] whitespace-pre-wrap">
                {selectedProblem ? (
                  <textarea
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full h-full min-h-[400px] bg-transparent text-green-400 font-mono text-sm resize-none focus:outline-none"
                    placeholder="Write your code here..."
                    spellCheck={false}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400">
                    <Code className="w-16 h-16 mb-4" />
                    <p className="text-lg font-medium">Select a problem from the sidebar</p>
                    <p className="text-sm mt-1">or create a new one to start coding</p>
                  </div>
                )}
              </div>

              {output && (
                <div className="border-t border-gray-200 bg-gray-900 text-white p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-300">Output</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${isRunning ? 'bg-yellow-500/20 text-yellow-400' : 'bg-green-500/20 text-green-400'}`}>
                      {isRunning ? 'Running...' : 'Complete'}
                    </span>
                  </div>
                  <pre className="text-sm text-green-400 whitespace-pre-wrap">{output}</pre>
                </div>
              )}
            </div>

            {selectedProblem && (
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => saveSession('attempted')}
                  className="flex-1 flex items-center justify-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-3 rounded-lg text-sm font-medium transition-colors"
                >
                  <Clock className="w-4 h-4" />
                  Mark as Attempted
                </button>
                <button
                  onClick={() => saveSession('solved')}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-lg text-sm font-medium transition-colors"
                >
                  <Check className="w-4 h-4" />
                  Mark as Solved
                </button>
                <button
                  onClick={() => deleteSession(selectedProblem.id)}
                  className="flex items-center justify-center gap-2 bg-red-100 hover:bg-red-200 text-red-600 px-4 py-3 rounded-lg text-sm font-medium transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b bg-gray-50">
                <h3 className="font-semibold text-gray-900">Problem Details</h3>
              </div>
              <div className="p-4">
                {selectedProblem ? (
                  <div className="space-y-4">
                    <div>
                      <h4 className="text-lg font-bold text-gray-900">{selectedProblem.problem_title}</h4>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${selectedProblem.difficulty === 'easy' ? 'bg-green-100 text-green-700' : selectedProblem.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                          {selectedProblem.difficulty}
                        </span>
                        <span className="text-xs font-medium" style={{ color: getPlatformColor(selectedProblem.platform) }}>
                          {platforms.find(p => p.id === selectedProblem.platform)?.name || 'Other'}
                        </span>
                        <span className="text-xs text-gray-400">
                          {languages.find(l => l.id === selectedProblem.language)?.name}
                        </span>
                      </div>
                    </div>
                    
                    {selectedProblem.problem_description && (
                      <div>
                        <h5 className="text-sm font-medium text-gray-700 mb-1">Description</h5>
                        <p className="text-sm text-gray-600">{selectedProblem.problem_description}</p>
                      </div>
                    )}
                    
                    {selectedProblem.problem_url && (
                      <a
                        href={selectedProblem.problem_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700"
                      >
                        <ExternalLink className="w-3 h-3" />
                        View Original Problem
                      </a>
                    )}

                    <div className="flex items-center gap-2 pt-2 border-t">
                      <span className={`text-xs px-2 py-0.5 rounded-full ${selectedProblem.status === 'solved' ? 'bg-green-100 text-green-700' : selectedProblem.status === 'attempted' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                        {selectedProblem.status === 'solved' ? 'Solved' : selectedProblem.status === 'attempted' ? 'Attempted' : 'Unsolved'}
                      </span>
                      <span className="text-xs text-gray-400">
                        {formatDate(selectedProblem.created_at)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Code className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p className="text-gray-500 text-sm">Select a problem</p>
                    <p className="text-xs text-gray-400 mt-1">to view details</p>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b bg-gray-50">
                <h3 className="font-semibold text-gray-900">Statistics</h3>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Problems</span>
                  <span className="font-semibold text-gray-900">{sessions.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Solved</span>
                  <span className="font-semibold text-green-600">{sessions.filter(s => s.status === 'solved').length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Attempted</span>
                  <span className="font-semibold text-yellow-600">{sessions.filter(s => s.status === 'attempted').length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Unsolved</span>
                  <span className="font-semibold text-gray-600">{sessions.filter(s => s.status === 'unsolved').length}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">All Problems</h3>
              <button
                onClick={loadSessions}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <RefreshCw className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            
            <div className="divide-y">
              {sessions.length === 0 ? (
                <div className="text-center py-12">
                  <Code className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500 text-sm">No problems yet</p>
                  <p className="text-xs text-gray-400 mt-1">Create or import a problem</p>
                </div>
              ) : (
                sessions.map((session) => (
                  <div
                    key={session.id}
                    className={`p-4 hover:bg-gray-50 transition-colors cursor-pointer ${selectedProblem?.id === session.id ? 'bg-indigo-50 border-l-4 border-indigo-600' : ''}`}
                    onClick={() => selectSession(session)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{session.problem_title}</h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${session.difficulty === 'easy' ? 'bg-green-100 text-green-700' : session.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                            {session.difficulty}
                          </span>
                          <span className="text-xs font-medium" style={{ color: getPlatformColor(session.platform) }}>
                            {platforms.find(p => p.id === session.platform)?.name || 'Other'}
                          </span>
                          <span className="text-xs text-gray-400">
                            {languages.find(l => l.id === session.language)?.name}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${session.status === 'solved' ? 'bg-green-100 text-green-700' : session.status === 'attempted' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
                          {session.status === 'solved' ? 'Solved' : session.status === 'attempted' ? 'Attempted' : 'Unsolved'}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); openEditForm(session); }}
                          className="p-1.5 hover:bg-gray-200 rounded transition-colors"
                        >
                          <Edit3 className="w-4 h-4 text-gray-400" />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }}
                          className="p-1.5 hover:bg-red-100 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {notification && (
        <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg ${
          notification.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
            <span className="text-sm font-medium">{notification.message}</span>
          </div>
        </div>
      )}

      {showEditForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingSession ? 'Edit Problem' : 'Create New Problem'}
              </h3>
              <button
                onClick={() => {
                  setShowEditForm(false);
                  setEditingSession(null);
                }}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="e.g., Two Sum"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={manualDescription}
                  onChange={(e) => setManualDescription(e.target.value)}
                  placeholder="Problem description..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
                <input
                  type="url"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="https://leetcode.com/problems/..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Platform</label>
                  <select
                    value={manualPlatform}
                    onChange={(e) => setManualPlatform(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {platforms.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Difficulty</label>
                  <select
                    value={manualDifficulty}
                    onChange={(e) => setManualDifficulty(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Language</label>
                <select
                  value={manualLanguage}
                  onChange={(e) => setManualLanguage(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {languages.map(l => (
                    <option key={l.id} value={l.id}>{l.name}</option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t bg-gray-50 flex items-center justify-end gap-3">
              <button
                onClick={() => {
                  setShowEditForm(false);
                  setEditingSession(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveProblem}
                disabled={isSaving}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-medium rounded-lg transition-colors"
              >
                {isSaving ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    {editingSession ? 'Update' : 'Create'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
