import { useState } from "react";
import { useApp } from "../lib/AppContext";
import { createSubject, deleteSubject, getSettings, updateSettings } from "../lib/db";
import { Settings, User, BookOpen, Mic, Shield, Bell, ChevronRight, Plus, Trash2, Moon, Palette, Key, Save, CheckCircle } from "lucide-react";

export default function SettingsPage() {
  const { userId, subjects, refreshSubjects } = useApp();
  const [activeTab, setActiveTab] = useState("profile");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState("#6366f1");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState({
    buddy_name: "Buddy",
    notification_email: true,
    notification_reminders: true,
    privacy_public: false,
    notion_enabled: false,
    notion_access_token: "",
    notion_database_id: "",
  });

  async function addSubject() {
    if (!userId || !newSubjectName.trim()) return;
    await createSubject(userId, newSubjectName.trim(), newSubjectColor);
    setNewSubjectName("");
    refreshSubjects();
  }

  async function removeSubject(id: string) {
    await deleteSubject(id);
    refreshSubjects();
  }

  async function saveSettings() {
    if (!userId) return;
    setSaving(true);
    try {
      await updateSettings(userId, settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  }

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "subjects", label: "Subjects", icon: BookOpen },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "privacy", label: "Privacy", icon: Shield },
    { id: "integrations", label: "Integrations", icon: Key },
  ];

  const subjectColors = ["#6366f1", "#8b5cf6", "#ec4899", "#ef4444", "#f97316", "#eab308", "#22c55e", "#14b8a6", "#06b6d4", "#3b82f6"];

  return (
    <div className="h-full flex flex-col">
      <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-white flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Settings
        </h1>
        <p className="text-sm text-zinc-500 mt-0.5">Customize your experience</p>
      </div>

      <div className="flex-1 overflow-hidden flex">
        {/* Sidebar */}
        <div className="w-48 border-r border-zinc-200 dark:border-zinc-800 p-4">
          <nav className="space-y-1">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeTab === tab.id
                    ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-lg mx-auto">
            {activeTab === "profile" && (
              <div className="space-y-6">
                <h2 className="text-lg font-medium text-zinc-900 dark:text-white">Profile Settings</h2>
                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Buddy's Name
                  </label>
                  <input
                    value={settings.buddy_name}
                    onChange={(e) => setSettings({ ...settings, buddy_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white"
                    placeholder="Buddy"
                  />
                  <p className="text-xs text-zinc-500 mt-1">What your AI study companion will call itself</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Display Name
                  </label>
                  <input
                    value={settings.buddy_name}
                    onChange={(e) => setSettings({ ...settings, buddy_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white"
                    placeholder="Your name"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white"
                    placeholder="you@example.com"
                  />
                </div>

                <button
                  onClick={saveSettings}
                  disabled={saving}
                  className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
                >
                  {saving ? "Saving..." : saved ? <><CheckCircle className="w-4 h-4" /> Saved</> : "Save Changes"}
                </button>
              </div>
            )}

            {activeTab === "subjects" && (
              <div className="space-y-6">
                <h2 className="text-lg font-medium text-zinc-900 dark:text-white">Your Subjects</h2>
                
                <div className="space-y-2">
                  {subjects.length === 0 ? (
                    <p className="text-sm text-zinc-500 py-4 text-center">No subjects added yet</p>
                  ) : (
                    subjects.map(subject => (
                      <div key={subject.id} className="flex items-center justify-between p-3 bg-zinc-50 dark:bg-zinc-800 rounded-xl">
                        <div className="flex items-center gap-3">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: subject.color }} />
                          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{subject.name}</span>
                        </div>
                        <button
                          onClick={() => removeSubject(subject.id)}
                          className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
                  <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-3">Add New Subject</p>
                  <div className="space-y-3">
                    <input
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Subject name (e.g., Calculus, Biology)"
                      className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white"
                      onKeyDown={(e) => e.key === "Enter" && addSubject()}
                    />
                    <div className="flex items-center gap-2">
                      {subjectColors.map(color => (
                        <button
                          key={color}
                          onClick={() => setNewSubjectColor(color)}
                          className={`w-7 h-7 rounded-full transition-transform ${
                            newSubjectColor === color ? "scale-110 ring-2 ring-offset-2 ring-zinc-400" : ""
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                    <button
                      onClick={addSubject}
                      disabled={!newSubjectName.trim()}
                      className="w-full py-2 bg-indigo-500 hover:bg-indigo-600 disabled:bg-zinc-300 dark:disabled:bg-zinc-700 text-white rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Add Subject
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "notifications" && (
              <div className="space-y-6">
                <h2 className="text-lg font-medium text-zinc-900 dark:text-white">Notification Preferences</h2>
                
                <div className="space-y-4">
                  {[
                    { key: "notification_email", label: "Email Digest", desc: "Weekly summary of your study progress" },
                    { key: "notification_reminders", label: "Study Reminders", desc: "Gentle nudges to review weak areas" },
                  ].map(item => (
                    <div key={item.key} className="flex items-start justify-between p-4 bg-zinc-50 dark:bg-zinc-800 rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{item.label}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.desc}</p>
                      </div>
                      <button
                        onClick={() => setSettings({ ...settings, [item.key]: !settings[item.key as keyof typeof settings] })}
                        className={`w-11 h-6 rounded-full transition-colors relative ${
                          settings[item.key as keyof typeof settings] ? "bg-indigo-500" : "bg-zinc-300 dark:bg-zinc-600"
                        }`}
                      >
                        <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                          settings[item.key as keyof typeof settings] ? "translate-x-5" : "translate-x-0.5"
                        }`} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "privacy" && (
              <div className="space-y-6">
                <h2 className="text-lg font-medium text-zinc-900 dark:text-white">Privacy & Data</h2>
                
                <div className="space-y-4">
                  <div className="p-4 bg-zinc-50 dark:bg-zinc-800 rounded-xl">
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1">Your Data</p>
                    <p className="text-xs text-zinc-500">All your study data is stored securely. We never share your information with third parties.</p>
                  </div>

                  <div className="flex items-start justify-between p-4 bg-zinc-50 dark:bg-zinc-800 rounded-xl">
                    <div>
                      <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Public Profile</p>
                      <p className="text-xs text-zinc-500 mt-0.5">Allow others to see your study achievements</p>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, privacy_public: !settings.privacy_public })}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        settings.privacy_public ? "bg-indigo-500" : "bg-zinc-300 dark:bg-zinc-600"
                      }`}
                    >
                      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        settings.privacy_public ? "translate-x-5" : "translate-x-0.5"
                      }`} />
                    </button>
                  </div>

                  <div className="p-4 border border-zinc-200 dark:border-zinc-700 rounded-xl">
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-2">Export Data</p>
                    <button className="px-4 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-lg text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                      Download ZIP
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "integrations" && (
              <div className="space-y-6">
                <h2 className="text-lg font-medium text-zinc-900 dark:text-white">Integrations</h2>
                
                <div className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
                        <span className="text-white font-bold text-sm">N</span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Notion</p>
                        <p className="text-xs text-zinc-500">Sync notes to Notion</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, notion_enabled: !settings.notion_enabled })}
                      className={`w-11 h-6 rounded-full transition-colors relative ${
                        settings.notion_enabled ? "bg-indigo-500" : "bg-zinc-300 dark:bg-zinc-600"
                      }`}
                    >
                      <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                        settings.notion_enabled ? "translate-x-5" : "translate-x-0.5"
                      }`} />
                    </button>
                  </div>
                  
                  {settings.notion_enabled && (
                    <div className="space-y-3 mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-700">
                      <input
                        value={settings.notion_access_token}
                        onChange={(e) => setSettings({ ...settings, notion_access_token: e.target.value })}
                        placeholder="Notion Integration Token"
                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white font-mono"
                      />
                      <input
                        value={settings.notion_database_id}
                        onChange={(e) => setSettings({ ...settings, notion_database_id: e.target.value })}
                        placeholder="Notion Database ID"
                        className="w-full px-3 py-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm text-zinc-900 dark:text-white font-mono"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
