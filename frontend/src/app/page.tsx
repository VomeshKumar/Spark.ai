"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Sparkles, ArrowRight, Wand2 } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { isAuthenticated, logout } = useAuth();
  
  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center">
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-[128px] animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-[128px] animate-pulse-slow" style={{ animationDelay: "2s" }} />
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto px-6 text-center">
        
        {/* Badge */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="inline-flex items-center space-x-2 glass-panel px-4 py-2 rounded-full text-sm text-primary mb-8 border-primary/20"
        >
          <Sparkles size={16} className="text-primary" />
          <span className="font-medium text-white/90">Spark AI Platform v2.0 Live</span>
        </motion.div>

        {/* Hero Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-white to-white/40 mb-6"
        >
          Imagine Everything. <br className="hidden md:block" />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            Render Anything.
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="text-lg md:text-xl text-foreground/60 max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Transform your raw ideas into breathtaking production-grade visuals. 
          Powered by a multi-agent AI architecture that understands your vision 
          and perfectly routes it to the optimal diffusion model.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          {isAuthenticated ? (
            <>
              <Link href="/generate">
                <Button size="lg" className="w-full sm:w-auto font-semibold text-lg group">
                  Start Generating
                  <Wand2 className="ml-2 w-5 h-5 group-hover:rotate-12 transition-transform" />
                </Button>
              </Link>
              <Link href="/gallery">
                <Button variant="glass" size="lg" className="w-full sm:w-auto text-lg group">
                  View Gallery
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Button onClick={logout} variant="ghost" size="lg" className="w-full sm:w-auto text-lg hover:bg-red-500/10 hover:text-red-400 border border-transparent hover:border-red-500/30">
                Log Out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button size="lg" className="w-full sm:w-auto font-semibold text-lg group">
                  Sign In
                  <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="glass" size="lg" className="w-full sm:w-auto text-lg">
                  Create Account
                </Button>
              </Link>
            </>
          )}
        </motion.div>

      </div>
    </div>
  );
}
