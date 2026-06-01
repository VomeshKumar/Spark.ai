"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Clock, Zap, ImageIcon, VideoIcon, UserCircle } from "lucide-react";

export interface StyleCardData {
  option_id: string;
  style_name: string;
  preview_description: string;
  estimated_time_seconds: number;
  cost_credits: number;
  recommended_output: "IMAGE" | "AVATAR" | "VIDEO";
  recommended_model: string;
}

interface StyleCardProps {
  data: StyleCardData;
  isSelected: boolean;
  onClick: () => void;
  index: number;
}

export function StyleCard({ data, isSelected, onClick, index }: StyleCardProps) {
  const OutputIcon = 
    data.recommended_output === "VIDEO" ? VideoIcon :
    data.recommended_output === "AVATAR" ? UserCircle : ImageIcon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      whileHover={{ scale: 1.03, y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "relative cursor-pointer overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300",
        isSelected 
          ? "border-primary bg-primary/10 shadow-[0_0_30px_rgba(139,92,246,0.15)]" 
          : "border-white/10 bg-surface-light hover:border-white/20 hover:bg-surface-lighter"
      )}
    >
      {/* Background Glow when selected */}
      {isSelected && (
        <div className="absolute -inset-24 z-0 bg-primary/20 opacity-50 blur-3xl pointer-events-none" />
      )}

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className={cn(
              "flex h-8 w-8 items-center justify-center rounded-lg",
              isSelected ? "bg-primary text-white" : "bg-white/10 text-white/70"
            )}>
              <OutputIcon size={16} />
            </div>
            <h3 className="font-semibold text-lg text-white">{data.style_name}</h3>
          </div>
          
          <div className="flex items-center space-x-1 text-xs font-medium px-2 py-1 rounded-full bg-accent/20 text-accent border border-accent/30">
            <Zap size={12} className="mr-1" />
            {data.cost_credits} {data.cost_credits === 1 ? 'Credit' : 'Credits'}
          </div>
        </div>

        <p className="text-sm text-foreground/70 mb-4 h-10 line-clamp-2">
          {data.preview_description}
        </p>

        <div className="flex items-center justify-between text-xs text-foreground/50 border-t border-white/5 pt-3">
          <div className="flex items-center">
            <Clock size={14} className="mr-1.5" />
            ~{data.estimated_time_seconds}s
          </div>
          <div className="px-2 py-0.5 rounded bg-black/40 border border-white/5">
            {data.recommended_model}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
