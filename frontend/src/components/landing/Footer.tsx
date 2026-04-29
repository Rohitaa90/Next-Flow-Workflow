"use client";

import React from "react";
import Link from "next/link";
import { Terminal, MessagesSquare, Globe } from "lucide-react";

export const Footer = () => {
  return (
    <footer className="py-20 px-4 bg-black border-t border-white/5 text-white/50">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-12">
        <div className="flex flex-col gap-6 max-w-sm">
          <Link href="/" className="text-2xl font-bold tracking-tighter text-white flex items-center gap-2">
             <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <div className="w-4 h-4 bg-black rounded-sm rotate-45" />
            </div>
            NextFlow
          </Link>
          <p className="text-sm font-medium leading-relaxed">
            The next generation of AI creative suites. 
            Empowering humans to orchestrate intelligence with beauty.
          </p>
          <div className="flex items-center gap-4">
            <MessagesSquare className="w-5 h-5 hover:text-white transition-colors cursor-pointer" />
            <Terminal className="w-5 h-5 hover:text-white transition-colors cursor-pointer" />
            <Globe className="w-5 h-5 hover:text-white transition-colors cursor-pointer" />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-12 text-sm font-medium">
          <div className="flex flex-col gap-4">
            <h4 className="text-white uppercase tracking-widest text-[10px] font-bold">Products</h4>
            <Link href="/canvas" className="hover:text-white transition-colors">NextFlow App</Link>
            <Link href="/features" className="hover:text-white transition-colors">Features</Link>
            <Link href="/real-time" className="hover:text-white transition-colors">Real-time</Link>
          </div>
          
          <div className="flex flex-col gap-4">
            <h4 className="text-white uppercase tracking-widest text-[10px] font-bold">Resources</h4>
            <Link href="/docs" className="hover:text-white transition-colors">Documentation</Link>
            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
            <Link href="/community" className="hover:text-white transition-colors">Community</Link>
          </div>

          <div className="flex flex-col gap-4">
            <h4 className="text-white uppercase tracking-widest text-[10px] font-bold">Legal</h4>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
          </div>
        </div>
      </div>
      
      <div className="max-w-6xl mx-auto mt-20 pt-8 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
        <p>© 2026 NextFlow AI Technologies Inc.</p>
        <p>Made with love by creatives for creatives.</p>
      </div>
    </footer>
  );
};
