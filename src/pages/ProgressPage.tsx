import { useState, useEffect } from "react";
import { TrendingUp, Clock, Brain, Mic, Flame, Calendar, Award, Code, Target, Terminal, CheckCircle } from "lucide-react";
import { db } from "@doable/data";
import { getRevisionItems, getTotalStats, getCodingSessions } from "../lib/db";

interface ProgressData {
  date: string;
  study_time_minutes: number;
  questions_attempted: number;
  lectures_watched: number;
}

interface CodingProblem {
  id: string;
  problem_title: string;
  difficulty: string;
  language: string;
  solution_code?: string;
  created_at: string;
}

export default function ProgressPage() {
  const [progress, setProgress] = useState<ProgressData[]>([]);
  const [totalStats, setTotalStats] = useState({ totalLectures: 0, totalTopics: 0, totalMistakes: 0, totalCodingProblems: 0 });
  const [codingProblems, setCodingProblems] = useState<CodingProblem[]>([]);
  const [revisionItems, setRevisionItems] = useState<any[]>([]);
  const [streak, setStreak] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [progressResult, statsData, revisionResult, codingData] = await Promise.all([
        db.query("SELECT date, study_time_minutes, questions_attempted, lectures_watched FROM study_progress ORDER BY date DESC LIMIT 30"),
        getTotalStats(),
        getRevisionItems(),
        getCodingSessions(),
      ]);

      let calculatedStreak = 0;
      if (progressResult.ok && progressResult.rows.length > 0) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        for (let i = 0; i < 365; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(checkDate.getDate() - i);
          const dateStr = checkDate.toISOString().split("T")[0];
          const dayData = progressResult.rows.find((r: any) => r.date === dateStr);
          if (dayData && ((dayData as any).study_time_minutes > 0 || (dayData as any).questions_attempted > 0)) {
            calculatedStreak++;
          } else if (i > 0) {
            break;
          }
        }
      }

      setProgress(progressResult.ok ? progressResult.rows as unknown as ProgressData[] : []);
      setTotalStats(statsData);
      setStreak(calculatedStreak);
      setRevisionItems(revisionResult as any[]);
      setCodingProblems(codingData as unknown as CodingProblem[]);
    } catch (error) {
      console.warn("Failed to load progress:", error);
      setProgress([]);
      setTotalStats({ totalLectures: 0, totalTopics: 0, totalMistakes: 0, totalCodingProblems: 0 });
      setStreak(0);
    }
    setIsLoading(false);
  };

  const totalStudyTime = progress.reduce((acc, p) => acc + (p.study_time_minutes || 0), 0);
  const avgDaily = progress.length > 0 ? Math.round(totalStudyTime / progress.length) : 0;
  const maxStudyTime = Math.max(...progress.map((p) => p.study_time_minutes || 0), 1);
  const totalQuestions = progress.reduce((acc, p) => acc + (p.questions_attempted || 0), 0);

  const difficultyStats = {
    easy: codingProblems.filter(p => p.difficulty === "easy").length,
    medium: codingProblems.filter(p => p.difficulty === "medium").length,
    hard: codingProblems.filter(p => p.difficulty === "hard").length,
  };

  const languageStats = codingProblems.reduce((acc: Record<string, number>, p) => {
    acc[p.language] = (acc[p.language] || 0) + 1;
    return acc;
  }, {});

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <TrendingUp className="w-6 h-6 text-green-600" />
          </div>
          <p className="text-gray-500">Loading your progress...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Progress</h1>
              <p className="text-sm text-gray-500">Your learning journey at a glance</p>
            </div>
          </div>
          {streak > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-50 rounded-full">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-sm font-medium text-orange-700">{streak} day streak</span>
            </div>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-3">
              <Clock className="w-5 h-5 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {totalStudyTime > 0 ? `${Math.floor(totalStudyTime / 60)}h ${totalStudyTime % 60}m` : "0m"}
            </p>
            <p className="text-sm text-gray-500">Total Study Time</p>
          </div>
          
          <div className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center mb-3">
              <Mic className="w-5 h-5 text-purple-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalStats.totalLectures}</p>
            <p className="text-sm text-gray-500">Lectures Recorded</p>
          </div>
          
          <div className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center mb-3">
              <Code className="w-5 h-5 text-indigo-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{codingProblems.length}</p>
            <p className="text-sm text-gray-500">Problems Practiced</p>
          </div>
          
          <div className="bg-white rounded-xl border p-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center mb-3">
              <Flame className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-2xl font-bold text-gray-900">{streak}</p>
            <p className="text-sm text-gray-500">Day Streak</p>
          </div>
        </div>

        {/* Coding Stats */}
        {codingProblems.length > 0 && (
          <div className="bg-white rounded-xl border p-6 mb-6">
            <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-indigo-600" />
              Coding Progress
            </h2>
            <div className="grid grid-cols-3 gap-6">
              <div>
                <p className="text-sm text-gray-500 mb-2">By Difficulty</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-600 font-medium">Easy</span>
                    <span className="text-lg font-bold text-gray-900">{difficultyStats.easy}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-yellow-600 font-medium">Medium</span>
                    <span className="text-lg font-bold text-gray-900">{difficultyStats.medium}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-red-600 font-medium">Hard</span>
                    <span className="text-lg font-bold text-gray-900">{difficultyStats.hard}</span>
                  </div>
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-2">By Language</p>
                <div className="space-y-2">
                  {Object.entries(languageStats).slice(0, 4).map(([lang, count]) => (
                    <div key={lang} className="flex items-center justify-between">
                      <span className="text-sm text-gray-700 font-medium capitalize">{lang}</span>
                      <span className="text-lg font-bold text-gray-900">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              <div>
                <p className="text-sm text-gray-500 mb-2">Recent Problems</p>
                <div className="space-y-1">
                  {codingProblems.slice(0, 3).map((p) => (
                    <div key={p.id} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-gray-700 truncate">{p.problem_title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Study Activity */}
        <div className="bg-white rounded-xl border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Study Activity</h2>
            <div className="text-sm text-gray-500">
              {progress.length > 0 ? `Avg: ${avgDaily} min/day` : "No activity recorded yet"}
            </div>
          </div>
          
          {progress.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Start studying to see your activity here</p>
              <p className="text-sm text-gray-400 mt-1">Record lectures and practice problems to track progress</p>
            </div>
          ) : (
            <>
              <div className="flex items-end gap-1 h-32">
                {progress.map((day, i) => (
                  <div
                    key={i}
                    className="flex-1 bg-gradient-to-t from-green-500 to-green-400 rounded-t-sm min-h-[4px] transition-all hover:from-green-600 hover:to-green-500"
                    style={{ height: `${Math.max(((day.study_time_minutes || 0) / maxStudyTime) * 100, 4)}%` }}
                    title={`${day.date}: ${day.study_time_minutes || 0} minutes`}
                  />
                ))}
              </div>
              <div className="flex justify-between mt-2 text-xs text-gray-400">
                <span>{progress.length} days ago</span>
                <span>Today</span>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Topics to Review</h2>
            {revisionItems.length === 0 ? (
              <div className="text-center py-8">
                <Award className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No items to review</p>
                <p className="text-sm text-gray-400 mt-1">Your review queue will build as you learn</p>
              </div>
            ) : (
              <div className="space-y-3">
                {revisionItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-purple-600 font-medium">{item.item_type}</span>
                      <span className="text-xs text-gray-500">Difficulty: {item.difficulty_rating || 3}/5</span>
                    </div>
                    <p className="text-sm text-gray-900">{item.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Learning Stats</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Target className="w-5 h-5 text-blue-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">Questions Attempted</span>
                </div>
                <span className="text-lg font-bold text-gray-900">{totalQuestions}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center">
                    <Brain className="w-5 h-5 text-indigo-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">Coding Problems</span>
                </div>
                <span className="text-lg font-bold text-gray-900">{codingProblems.length}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <Brain className="w-5 h-5 text-green-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">Topics Tracked</span>
                </div>
                <span className="text-lg font-bold text-gray-900">{totalStats.totalTopics}</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <Award className="w-5 h-5 text-red-600" />
                  </div>
                  <span className="text-sm font-medium text-gray-700">Mistakes Logged</span>
                </div>
                <span className="text-lg font-bold text-gray-900">{totalStats.totalMistakes}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
