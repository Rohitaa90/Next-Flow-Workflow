"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Play } from "lucide-react";

export const Hero = () => {
  return (
    <section className="relative pt-40 pb-20 overflow-hidden flex flex-col items-center text-center">
      <div className="hero-glow" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="z-10 px-4"
      >
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 text-gradient max-w-5xl">
          NextFlow: The Creative AI<br />Workflow Engine.
        </h1>
        
        <p className="text-lg md:text-xl text-white/50 max-w-3xl mx-auto mb-8 font-medium leading-relaxed">
          Generate, automate, and orchestrate complex AI workflows in real-time. 
          The industry's most intuitive node-based creative suite. 
        </p>

        <div className="flex flex-col md:flex-row items-center justify-center gap-6">
          <Link 
            href="/canvas"
            className="bg-white text-black px-10 py-5 rounded-full text-lg font-bold hover:scale-105 transition-transform shadow-[0_0_40px_-5px_rgba(255,255,255,0.4)]"
          >
            Launch NextFlow App
          </Link>
          
          <button className="flex items-center gap-3 text-lg font-semibold text-white hover:text-white/80 transition-colors group">
            <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center bg-white/5 group-hover:bg-white/10 transition-all">
              <Play className="w-5 h-5 fill-white" />
            </div>
            See how it works
          </button>
        </div>
      </motion.div>

      {/* Visual Showcase Placeholder */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, delay: 0.2 }}
        className="mt-20 w-[95%] max-w-6xl aspect-video rounded-2xl border border-white/10 glass-card p-4 overflow-hidden shadow-2xl relative"
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent z-10" />
        <img 
          src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2564&auto=format&fit=crop" 
          alt="NextFlow Workflow Preview"
          className="w-full h-full object-cover rounded-xl"
        />
        <div className="absolute bottom-8 left-8 z-20 flex flex-col items-start gap-2">
           <span className="text-xs font-bold uppercase tracking-widest text-white/40">Real-time Performance</span>
           <h3 className="text-2xl font-bold">Latency under 50ms</h3>
        </div>
      </motion.div>
    </section>
  );
};
