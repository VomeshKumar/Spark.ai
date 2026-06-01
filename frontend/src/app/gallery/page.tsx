"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Download, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface GalleryItem {
  id: string;
  output_url: string;
  prompt: string;
  style_name: string;
  created_at: string;
}

export default function GalleryPage() {
  const { token } = useAuth();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/v1/gallery", {
          headers: {
            "Authorization": `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.items) {
          setItems(data.items);
        }
      } catch (error) {
        console.error("Failed to fetch gallery:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchGallery();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 pt-10 px-6">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="mb-12 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60 inline-flex items-center">
              <Sparkles className="text-primary mr-3" />
              Your Vault
            </h1>
            <p className="text-white/50 mt-2">A collection of your beautifully generated assets.</p>
          </div>
          <div className="flex gap-4">
            <Link href="/generate" className="text-primary hover:text-primary-hover flex items-center text-sm font-medium transition-colors">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Studio
            </Link>
            <Link href="/settings" className="px-4 py-2 bg-purple-500/20 border border-purple-500/50 text-purple-300 rounded-lg hover:bg-purple-500/30 transition-colors font-medium text-sm">
              ⚙️ Settings
            </Link>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-32">
            <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
            <p className="text-white/50">Loading your creations...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && items.length === 0 && (
          <div className="glass-panel rounded-3xl p-16 text-center border-white/5">
            <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Sparkles className="w-10 h-10 text-primary" />
            </div>
            <h3 className="text-2xl font-semibold mb-2">It&apos;s quiet in here</h3>
            <p className="text-white/50 mb-8 max-w-md mx-auto">
              You haven&apos;t generated any assets yet. Head over to the studio to start bringing your ideas to life.
            </p>
            <Link href="/generate" className="inline-flex items-center justify-center h-11 px-8 rounded-xl bg-primary text-white hover:bg-primary-hover transition-colors shadow-[0_0_15px_rgba(139,92,246,0.3)]">
              Open Studio
            </Link>
          </div>
        )}

        {/* Masonry Grid */}
        {!isLoading && items.length > 0 && (
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            <AnimatePresence>
              {items.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="relative group overflow-hidden rounded-2xl break-inside-avoid border border-white/10 bg-surface-light"
                >
                  <div className="relative w-full aspect-square">
                    <Image 
                      src={item.output_url} 
                      alt={item.prompt} 
                      fill 
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                      unoptimized
                    />
                  </div>
                  
                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-5">
                    <span className="text-xs font-medium px-2 py-1 rounded bg-primary/20 text-primary border border-primary/30 self-start mb-3">
                      {item.style_name}
                    </span>
                    <p className="text-sm text-white/90 line-clamp-3 mb-4 leading-relaxed shadow-sm">
                      &quot;{item.prompt}&quot;
                    </p>
                    
                    <div className="flex items-center justify-between mt-auto">
                      <span className="text-xs text-white/40 font-mono">
                        {new Date(item.created_at).toLocaleDateString()}
                      </span>
                      <a 
                        href={item.output_url} 
                        download 
                        target="_blank" 
                        rel="noreferrer"
                        className="w-10 h-10 rounded-full bg-white/10 hover:bg-primary/20 flex items-center justify-center backdrop-blur-md border border-white/20 transition-colors text-white"
                        title="Download Asset"
                      >
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

      </div>
    </div>
  );
}
