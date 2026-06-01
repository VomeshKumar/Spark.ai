"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { StyleCard, StyleCardData } from "@/components/ui/StyleCard";
import { Wand2, Loader2, Sparkles, Send, CheckCircle2, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export default function GeneratePage() {
  const { token, logout } = useAuth();
  const [prompt, setPrompt] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [strategies, setStrategies] = useState<StyleCardData[]>([]);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isDispatching, setIsDispatching] = useState(false);
  
  // Upload states
  const [uploadedAssetId, setUploadedAssetId] = useState<string | null>(null);
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    
    try {
      const response = await fetch("http://localhost:8000/api/v1/assets/upload", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });
      
      const data = await response.json();
      if (data.asset_id) {
        setUploadedAssetId(data.asset_id);
        setUploadedImageUrl(data.url);
      }
    } catch (err) {
      console.error("Upload failed", err);
    } finally {
      setIsUploading(false);
    }
  };
  
  // Real-time states
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [finalImage, setFinalImage] = useState<string | null>(null);
  
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    return () => {
      if (ws.current) ws.current.close();
    };
  }, []);

  const handleAnalyze = async () => {
    if (!prompt.trim()) return;
    
    setIsAnalyzing(true);
    setStrategies([]);
    setSelectedOptionId(null);
    setJobStatus(null);
    setProgress(0);
    setFinalImage(null);
    
    try {
      const response = await fetch("http://localhost:8000/api/v1/generation/strategy", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}` 
        },
        body: JSON.stringify({ raw_input: prompt, uploaded_asset_id: uploadedAssetId })
      });
      
      const data = await response.json();
      if (data.generation_options) {
        setStrategies(data.generation_options);
      }
    } catch (error) {
      console.error("Failed to analyze prompt:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const connectWebSocket = (url: string) => {
    ws.current = new WebSocket(url);
    
    ws.current.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.event === "job_progress") {
        setProgress(payload.data.progress_percent);
        setJobStatus(payload.data.phase === "DALL-E 3 INFERENCE" ? "Generating Image via DALL-E 3..." : `Generating... Step ${payload.data.active_step}/${payload.data.total_steps}`);
      } else if (payload.event === "job_completed") {
        setProgress(100);
        setJobStatus("Generation Complete!");
        setFinalImage(payload.data.output_url);
        ws.current?.close();
      } else if (payload.event === "job_failed") {
        setJobStatus(`Generation Failed: ${payload.data.error || "Unknown Error"}`);
        ws.current?.close();
      }
    };
    
    ws.current.onerror = (error) => {
      console.error("WebSocket error:", error);
    };
  };

  const handleDispatch = async () => {
    if (!selectedOptionId) return;
    
    setIsDispatching(true);
    
    try {
      const response = await fetch("http://localhost:8000/api/v1/generation/dispatch", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt_pack: {
            enhanced_prompt: prompt,
            style_tags: [],
            camera_settings: []
          },
          selected_option_id: selectedOptionId,
          source_asset_id: uploadedAssetId,
          aspect_ratio: "16:9",
          output_type: "IMAGE"
        })
      });
      
      const data = await response.json();
      if (data.websocket_stream_url) {
        setJobStatus(`Job Queued (Pos: ${data.queue_position})`);
        connectWebSocket(data.websocket_stream_url);
      }
    } catch (error) {
      console.error("Failed to dispatch job:", error);
      setJobStatus("Failed to connect to GPU cluster.");
    } finally {
      setIsDispatching(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 pt-10 px-6">
      <div className="max-w-4xl mx-auto">
        
        {/* Top Nav */}
        <div className="flex justify-end gap-4 mb-8">
          <Link href="/gallery" className="px-4 py-2 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 transition-colors">
            Gallery
          </Link>
          <Link href="/settings" className="px-4 py-2 bg-purple-500/20 border border-purple-500/50 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors font-medium">
            ⚙️ Settings
          </Link>
          <button onClick={logout} className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg hover:bg-red-500/20 transition-colors">
            Logout
          </button>
        </div>

        {/* Header */}
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 inline-flex items-center">
            <Sparkles className="text-primary mr-3" />
            Studio Workspace
          </h1>
          <p className="text-white/50 mt-2">Describe your vision. Let our AI agents architect the rest.</p>
        </div>

        {/* Input Phase */}
        <motion.div 
          className="glass-panel rounded-2xl p-6 mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. A cyberpunk samurai standing in a neon-lit alleyway raining, cinematic lighting..."
              className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-4 pb-14 text-white placeholder-white/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 resize-none transition-all"
            />
            
            {/* Left side actions (Upload Icon or Preview) */}
            <div className="absolute bottom-4 left-4 flex items-center">
              {isUploading ? (
                <div className="flex items-center text-white/50 text-sm">
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                </div>
              ) : uploadedImageUrl ? (
                <div className="flex items-center bg-white/5 border border-white/10 rounded-full pr-3 py-1 hover:bg-white/10 transition-colors">
                  <img src={uploadedImageUrl} alt="Uploaded" className="w-6 h-6 object-cover rounded-full ml-1 border border-white/20" />
                  <span className="text-xs text-white/70 mx-2 hidden sm:inline-block">Image attached</span>
                  <button 
                    onClick={(e) => { e.preventDefault(); setUploadedAssetId(null); setUploadedImageUrl(null); }}
                    className="text-xs text-white/40 hover:text-red-400 font-bold ml-1"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/50 hover:text-white transition-colors cursor-pointer" title="Upload Reference Image">
                  <input 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleFileUpload}
                  />
                  <ImageIcon className="w-5 h-5" />
                </label>
              )}
            </div>

            {/* Right side actions */}
            <div className="absolute bottom-4 right-4">
              <Button 
                onClick={handleAnalyze} 
                disabled={!prompt.trim() || isAnalyzing}
                isLoading={isAnalyzing}
              >
                {!isAnalyzing && <Wand2 className="mr-2 w-4 h-4" />}
                Analyze Concept
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Strategy Phase */}
        <AnimatePresence>
          {strategies.length > 0 && !jobStatus && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8"
            >
              <h2 className="text-xl font-semibold mb-4 text-white/90">Select a Generation Strategy</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {strategies.map((strategy, idx) => (
                  <StyleCard
                    key={strategy.option_id}
                    data={strategy}
                    index={idx}
                    isSelected={selectedOptionId === strategy.option_id}
                    onClick={() => setSelectedOptionId(strategy.option_id)}
                  />
                ))}
              </div>
              
              <motion.div 
                className="mt-8 flex justify-end"
                initial={{ opacity: 0 }}
                animate={{ opacity: selectedOptionId ? 1 : 0 }}
              >
                <Button 
                  size="lg" 
                  onClick={handleDispatch}
                  disabled={!selectedOptionId || isDispatching}
                  isLoading={isDispatching}
                >
                  {!isDispatching && <Send className="mr-2 w-5 h-5" />}
                  Dispatch to GPU
                </Button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dispatch & Progress Phase */}
        <AnimatePresence>
          {jobStatus && !finalImage && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-8 rounded-2xl glass-panel border border-primary/20 text-center"
            >
              <Loader2 className="w-12 h-12 text-primary mx-auto mb-4 animate-spin" />
              <h3 className="text-xl font-medium text-white/90 mb-6">{jobStatus}</h3>
              
              {/* Progress Bar */}
              <div className="w-full max-w-md mx-auto bg-black/50 rounded-full h-4 border border-white/10 overflow-hidden relative">
                <motion.div 
                  className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-primary to-accent"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <p className="mt-2 text-sm text-primary font-mono">{progress}%</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Result Phase */}
        <AnimatePresence>
          {finalImage && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-panel p-4 rounded-2xl border-primary/30 shadow-[0_0_40px_rgba(139,92,246,0.15)]"
            >
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center text-green-400 font-medium">
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Generation Complete
                </div>
                <Button variant="secondary" size="sm" onClick={() => setFinalImage(null)}>
                  Create New
                </Button>
              </div>
              
              <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black">
                <Image 
                  src={finalImage} 
                  alt="Generated Result" 
                  fill 
                  className="object-cover"
                  unoptimized
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
