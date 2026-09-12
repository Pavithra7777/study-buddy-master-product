import { useState, useEffect, ReactNode } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { Sparkles, BookOpen, Mic, Code, Brain, BarChart3, Settings, Check } from "lucide-react";
import BuddyPage from "./pages/BuddyPage";
import LecturePage from "./pages/LecturePage";
import KnowledgePage from "./pages/KnowledgePage";
import CodeLabPage from "./pages/CodeLabPage";
import NotesPage from "./pages/NotesPage";
import ProgressPage from "./pages/ProgressPage";
import SettingsPage from "./pages/SettingsPage";
import { getProfile, createProfile } from "./lib/db";
import { AppProvider } from "./lib/AppContext";

interface SidebarItemProps {
  icon: React.ElementType;
  label: string;
  path: string;
  isActive: boolean;
  onClick: () => void;
}

function SidebarItem({ icon: Icon, label, isActive, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
        isActive ? "bg-purple-100 text-purple-700" : "text-gray-600 hover:bg-gray-100"
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="font-medium text-sm">{label}</span>
    </button>
  );
}

function Onboarding({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleFinish = async () => {
    setIsLoading(true);
    try {
      // Use consistent ID so getProfile("default") finds this profile
      await createProfile("default", "local@studybuddy.app", name || "Student");
      onComplete();
    } catch (error) {
      console.warn("Failed to setup:", error);
      onComplete();
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-indigo-700 to-purple-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Study Buddy</h1>
            <p className="text-sm text-gray-500">Your friendly AI companion</p>
          </div>
        </div>

        {step === 0 && (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Hey there! 👋</h2>
            <p className="text-gray-500 mb-6">
              I'm your personal study companion. Ask me anything — academic topics, emotional support, 
              life advice, or just someone to chat with. I'm here for you!
            </p>
            <button
              onClick={() => setStep(1)}
              className="w-full py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-colors"
            >
              Let's Go!
            </button>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="text-xl font-bold text-gray-900 mb-2">What should I call you?</h2>
            <p className="text-gray-500 mb-6">No pressure — you can skip this too!</p>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name (optional)..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl mb-4 focus:outline-none focus:ring-2 focus:ring-purple-500"
              autoFocus
            />
            <button
              onClick={handleFinish}
              disabled={isLoading}
              className="w-full py-3 bg-purple-600 text-white font-medium rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50"
            >
              {isLoading ? "Setting up..." : "Start Chatting"}
            </button>
          </>
        )}

        <div className="flex justify-center gap-2 mt-6">
          {[0, 1].map((i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-colors ${step === i ? "bg-purple-600" : "bg-gray-300"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MainApp({ currentPage, onNavigate }: { currentPage: string; onNavigate: (page: string) => void }) {
  const navItems = [
    { id: "buddy", icon: Sparkles, label: "Buddy" },
    { id: "lectures", icon: Mic, label: "Lectures" },
    { id: "knowledge", icon: Brain, label: "Knowledge" },
    { id: "codelab", icon: Code, label: "Code Lab" },
    { id: "notes", icon: BookOpen, label: "Notes" },
    { id: "progress", icon: BarChart3, label: "Progress" },
    { id: "settings", icon: Settings, label: "Settings" },
  ];

  const renderPage = () => {
    switch (currentPage) {
      case "buddy": return <BuddyPage />;
      case "lectures": return <LecturePage />;
      case "knowledge": return <KnowledgePage />;
      case "codelab": return <CodeLabPage />;
      case "notes": return <NotesPage />;
      case "progress": return <ProgressPage />;
      case "settings": return <SettingsPage />;
      default: return <BuddyPage />;
    }
  };

  return (
    <div className="h-screen flex bg-gray-50">
      <aside className="w-56 border-r bg-white flex flex-col">
        <div className="p-4 border-b">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h1 className="font-bold text-gray-900">Study Buddy</h1>
              <p className="text-xs text-gray-500">AI-powered learning</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              path={item.id}
              isActive={currentPage === item.id}
              onClick={() => onNavigate(item.id)}
            />
          ))}
        </nav>

        <div className="p-4 border-t">
          <div className="p-3 bg-purple-50 rounded-xl">
            <p className="text-sm font-medium text-purple-900">Pro Tip</p>
            <p className="text-xs text-purple-700 mt-1">Ask Buddy anything — no topic is off limits!</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-hidden">
        {renderPage()}
      </main>
    </div>
  );
}

export default function App() {
  const [isOnboarded, setIsOnboarded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("currentPage") || "buddy";
    }
    return "buddy";
  });

  useEffect(() => {
    sessionStorage.setItem("currentPage", currentPage);
  }, [currentPage]);

  useEffect(() => {
    checkOnboarding();
  }, []);

  const checkOnboarding = async () => {
    try {
      const profile = await getProfile("default");
      setIsOnboarded(!!profile);
    } catch (error) {
      setIsOnboarded(false);
    }
    setIsLoading(false);
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Sparkles className="w-6 h-6 text-purple-600" />
          </div>
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isOnboarded) {
    return <Onboarding onComplete={() => setIsOnboarded(true)} />;
  }

  return <AppProvider userId="default"><MainApp currentPage={currentPage} onNavigate={setCurrentPage} /></AppProvider>;
}
