"use client";

import React from "react";
import { motion } from "framer-motion";
import { Zap, Share2, Layers, Cpu } from "lucide-react";

const featureList = [
  {
    title: "Visual Logic Builder",
    description: "Compose complex AI workflows with a high-performance node-based editor. No code, just flow.",
    icon: <Zap className="w-6 h-6 text-white" />,
    label: "Fastest in Industry"
  },
  {
    title: "Multi-Agent Hub",
    description: "Deploy and orchestrate multiple AI agents working in sync to solve sophisticated tasks.",
    icon: <Share2 className="w-6 h-6 text-white" />,
    label: "Collaborative"
  },
  {
    title: "Real-time Orchestration",
    description: "Execute nodes across distributed systems with zero latency. Monitor every step live.",
    icon: <Cpu className="w-6 h-6 text-white" />,
    label: "Active Monitoring"
  },
  {
    title: "Unlimited Scalability",
    description: "Scale from simple scripts to enterprise-grade AI infrastructures without breaking a sweat.",
    icon: <Layers className="w-6 h-6 text-white" />,
    label: "Cloud Native"
  }
];

export const Features = () => {
  return (
    <section id="features" className="py-32 px-4 bg-black relative">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col items-center text-center mb-20">
           <h2 className="text-4xl md:text-5xl font-bold mb-6">Designed for Performance.</h2>
           <p className="text-xl text-white/50 max-w-2xl">
             NextFlow offers the world's most powerful interfaces for AI orchestration. 
             Skip technical bottlenecks and get right into your creative flow.
           </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featureList.map((f, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card rounded-2xl p-8 flex flex-col gap-6"
            >
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                  {f.icon}
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30 border border-white/5 px-3 py-1 rounded-full">
                  {f.label}
                </span>
              </div>
              
              <div>
                <h3 className="text-2xl font-bold mb-3">{f.title}</h3>
                <p className="text-white/40 leading-relaxed text-lg">
                  {f.description}
                </p>
              </div>

              <div className="mt-auto pt-4 flex items-center gap-2 text-sm font-semibold text-white/60 hover:text-white transition-colors cursor-pointer group">
                Learn more
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
