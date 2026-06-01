"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";

type TaskType = "TEXT" | "IMAGE" | "AVATAR" | "VIDEO";

interface LLMConfig {
  id?: string;
  task_type: TaskType;
  provider_name: string;
  model_name: string;
  api_key: string;
  api_base: string;
  is_active: boolean;
}

export default function SettingsPage() {
  const { token, logout } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<TaskType>("TEXT");
  const [configs, setConfigs] = useState<LLMConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Form State
  const [providerName, setProviderName] = useState("");
  const [modelName, setModelName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiBase, setApiBase] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!token) {
      router.push("/login");
      return;
    }
    fetchConfigs();
  }, [token, router]);

  const fetchConfigs = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/v1/settings/llm", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.status === 401) logout();
      if (!res.ok) throw new Error("Failed to fetch configs");
      const data = await res.json();
      setConfigs(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        task_type: activeTab,
        provider_name: providerName,
        model_name: modelName,
        api_key: apiKey || null,
        api_base: apiBase || null,
        is_active: isActive
      };

      const res = await fetch("http://localhost:8000/api/v1/settings/llm", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Failed to save config");
      
      await fetchConfigs();
      // Reset form
      setProviderName("");
      setModelName("");
      setApiKey("");
      setApiBase("");
    } catch (error) {
      console.error(error);
      alert("Error saving configuration");
    } finally {
      setSaving(false);
    }
  };

  const activeConfigs = configs.filter(c => c.task_type === activeTab);

  if (loading) return <div className="min-h-screen pt-32 text-center text-white">Loading...</div>;

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-24 px-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#8b5cf6] rounded-full blur-[150px] opacity-20 pointer-events-none"></div>
      
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-cyan-400 mb-8">
          Platform AI Settings
        </h1>
        
        <div className="flex gap-8">
          {/* Sidebar / Tabs */}
          <div className="w-64 flex-shrink-0">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col gap-2 backdrop-blur-xl">
              {(["TEXT", "IMAGE", "AVATAR", "VIDEO"] as TaskType[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 rounded-xl text-left font-medium transition-all ${
                    activeTab === tab 
                      ? "bg-gradient-to-r from-purple-500/20 to-cyan-500/20 border-l-2 border-cyan-400 text-white" 
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab === "TEXT" && "📝 Prompt Engine"}
                  {tab === "IMAGE" && "🎨 Image Engine"}
                  {tab === "AVATAR" && "👤 Avatar Engine"}
                  {tab === "VIDEO" && "🎬 Video Engine"}
                </button>
              ))}
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1 space-y-8">
            
            {/* Form */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl">
              <h2 className="text-2xl font-semibold mb-6">Add / Update Provider</h2>
              <form onSubmit={handleSave} className="grid grid-cols-2 gap-6">
                <div className="col-span-1">
                  <label className="block text-sm text-gray-400 mb-2">Provider Name</label>
                  <input 
                    required
                    value={providerName}
                    onChange={(e) => setProviderName(e.target.value)}
                    placeholder="e.g. openrouter, openai, fal-ai"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block text-sm text-gray-400 mb-2">Model String</label>
                  <input 
                    required
                    value={modelName}
                    onChange={(e) => setModelName(e.target.value)}
                    placeholder="e.g. openai/gpt-4o, dall-e-3"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm text-gray-400 mb-2">API Key</label>
                  <input 
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm text-gray-400 mb-2">API Base URL (Optional - required for OpenRouter)</label>
                  <input 
                    value={apiBase}
                    onChange={(e) => setApiBase(e.target.value)}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>
                <div className="col-span-2 flex items-center justify-between mt-2">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input 
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-5 h-5 rounded border-white/20 bg-black/50 text-purple-500 focus:ring-purple-500 focus:ring-offset-black"
                    />
                    <span className="text-gray-300">Set as Active Model for {activeTab}</span>
                  </label>
                  <button 
                    type="submit" 
                    disabled={saving}
                    className="bg-gradient-to-r from-purple-500 to-cyan-500 hover:from-purple-400 hover:to-cyan-400 px-8 py-3 rounded-xl font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Configuration"}
                  </button>
                </div>
              </form>
            </div>

            {/* List Active Configs */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-xl">
              <h2 className="text-xl font-semibold mb-6">Configured Models for {activeTab}</h2>
              {activeConfigs.length === 0 ? (
                <p className="text-gray-500">No models configured for this engine yet.</p>
              ) : (
                <div className="space-y-4">
                  {activeConfigs.map(config => (
                    <div key={config.id} className="flex items-center justify-between p-4 bg-black/30 border border-white/5 rounded-xl">
                      <div>
                        <div className="flex items-center gap-3">
                          <h3 className="font-medium text-white">{config.provider_name}</h3>
                          {config.is_active && (
                            <span className="px-2 py-1 text-xs font-semibold bg-green-500/20 text-green-400 rounded-md border border-green-500/20">
                              ACTIVE
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-400 mt-1">{config.model_name}</p>
                      </div>
                      <div className="text-sm text-gray-500 font-mono bg-black/50 px-3 py-1 rounded-lg">
                        {config.api_base || "Default Endpoint"}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
