"use client";

import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: "primary" | "secondary" | "ghost" | "glass";
  size?: "sm" | "md" | "lg" | "icon";
  isLoading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, children, ...props }, ref) => {
    
    const baseStyles = "relative inline-flex items-center justify-center font-medium transition-colors focus:outline-none disabled:opacity-50 disabled:pointer-events-none overflow-hidden rounded-xl";
    
    const variants = {
      primary: "bg-primary text-white hover:bg-primary-hover shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)] border border-primary-hover/50",
      secondary: "bg-surface-light text-foreground hover:bg-surface-lighter border border-white/10",
      ghost: "bg-transparent hover:bg-white/5 text-foreground",
      glass: "glass-panel text-white hover:bg-white/10 border-white/20"
    };

    const sizes = {
      sm: "h-9 px-4 text-xs",
      md: "h-11 px-6 text-sm",
      lg: "h-14 px-8 text-base",
      icon: "h-11 w-11"
    };

    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={isLoading || props.disabled}
        {...props}
      >
        {isLoading && (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        )}
        <span className={cn("relative z-10 flex items-center justify-center", isLoading && "opacity-80")}>
          {children as React.ReactNode}
        </span>
        
        {/* Shine effect for primary button */}
        {variant === "primary" && !isLoading && (
          <motion.div
            className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"
            animate={{
              translateX: ["-100%", "200%"]
            }}
            transition={{
              repeat: Infinity,
              duration: 2.5,
              ease: "linear",
              repeatDelay: 1
            }}
          />
        )}
      </motion.button>
    );
  }
);
Button.displayName = "Button";
