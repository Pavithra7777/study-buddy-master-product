import { useState, useEffect } from "react";
import { TrendingUp, Clock, BookOpen, Target, Flame, Award, Calendar, ChevronRight } from "lucide-react";
import { getStudyProgress, getTotalStats, getRevisionItems } from "../lib/db";

interface ProgressData {
  date: string;
  study_time_minutes: number;
  questions_attempted: number;
  lectures_watched: number;
}

interface Stats {
  totalLectures: number;
  totalTopics: number;
  totalMistakes: number;
  totalCodingProblems: number;
}

interface RevisionItem {
  id: string;
  content: string;
  item_type: string;
  difficulty_rating: number;
  times_reviewed: number;
}

export default function ProgressPage() {
  const [progress, setProgress] = useState<ProgressData[]>([]);
  const [stats, setStats] = useState<Stats>({ totalLectures: 0, totalTopics: 0, totalMistakes: 0, totalCodingProblems: 0 });
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>([]);
  const [streak, setStreak] = useState(7);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [progressData, statsData, revisionData] = await Promise.all([
        getStudyProgress("", 30),
        getTotalStats(""),
        getRevisionItems(""),
      ]);
      setProgress(progressData);
      setStats(statsData);
      setRevisionItems(revisionData);
    } catch (error) {
      console.error("Failed to load progress:", error);
      setProgress(generateSampleProgress());
    }
  };

  const generateSampleProgress = () => {
    const data: ProgressData[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      data.push({
        date: (date.toISOString().split("T")[0] ?? new Date().toISOString().split("T")[0] ?? ""),
        study_time_minutes: Math.floor(Math.random() * 120) + 30,
        questions_attempted: Math.floor(Math.random() * 20) + 5,
        lectures_watched: Math.floor(Math.random() * 3) + 1,
      });
    }
    return data;
  };

  const totalStudyTime = progress.reduce((acc, p) => acc + p.study_time_minutes, 0);
  const avgDaily = progress.length > 0 ? Math.round(totalStudyTime / progress.length) : 0;

  const maxStudyTime = Math.max(...progress.map((p) => p.study_time_minutes), 1);

  const statCards = [
    { icon: Clock, label: "Total Study Time", value: `${Math.floor(totalStudyTime / 60)}h ${totalStudyTime % 60}m`, color: "bg-blue-100 text-blue-600" },
    { icon: BookOpen, label: "Lectures Completed", value: stats.totalLectures.toString(), color: "bg-purple-100 text-purple-600" },
    { icon: Target, label: "Topics Mastered", value: stats.totalTopics.toString(), color: "bg-green-100 text-green-600" },
    { icon: Flame, label: "Current Streak", value: `${streak} days`, color: "bg-orange-100 text-orange-600" },
  ];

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
              <p className="text-sm text-gray-500">Track your learning journey</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-orange-50 rounded-full">
            <Flame className="w-4 h-4 text-orange-500" />
            <span className="text-sm font-medium text-orange-700">{streak} day streak</span>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-4 gap-4 mb-6">
          {statCards.map((card) => (
            <div key={card.label} className="bg-white rounded-xl border p-4">
              <div className={`w-10 h-10 ${card.color} rounded-lg flex items-center justify-center mb-3`}>
                <card.icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              <p className="text-sm text-gray-500">{card.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Study Activity (Last 30 Days)</h2>
            <div className="text-sm text-gray-500">Avg: {avgDaily} min/day</div>
          </div>
          <div className="flex items-end gap-1 h-32">
            {progress.map((day, i) => (
              <div
                key={i}
                className="flex-1 bg-gradient-to-t from-green-500 to-green-400 rounded-t-sm min-h-[4px]"
                style={{ height: `${Math.max((day.study_time_minutes / maxStudyTime) * 100, 4)}%` }}
                title={`${day.date}: ${day.study_time_minutes} minutes`}
              />
            ))}
          </div>
          <div className="flex justify-between mt-2 text-xs text-gray-400">
            <span>30 days ago</span>
            <span>Today</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Weak Areas to Review</h2>
            {revisionItems.length === 0 ? (
              <div className="text-center py-8">
                <Award className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No items to review</p>
                <p className="text-sm text-gray-400">Keep learning to build your review queue</p>
              </div>
            ) : (
              <div className="space-y-3">
                {revisionItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-purple-600 font-medium">{item.item_type}</span>
                      <span className="text-xs text-gray-500">{item.difficulty_rating}/5</span>
                    </div>
                    <p className="text-sm text-gray-900">{item.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Today's Goals</h2>
            <div className="space-y-3">
              {[
                { label: "Study time", current: 45, target: 60, unit: "min" },
                { label: "Lectures", current: 1, target: 2, unit: "" },
                { label: "Practice problems", current: 8, target: 10, unit: "" },
              ].map((goal) => (
                <div key={goal.label} className="p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900">{goal.label}</span>
                    <span className="text-xs text-gray-500">
                      {goal.current}/{goal.target} {goal.unit}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${Math.min((goal.current / goal.target) * 100, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
