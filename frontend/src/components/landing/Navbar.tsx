"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { MoveRight } from "lucide-react";
import { SignedIn, SignedOut, UserButton } from '@clerk/nextjs';

export const Navbar = () => {
  return (
    <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-5xl">
      <div className="glass-nav rounded-full px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-xl font-bold tracking-tighter flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center">
              <div className="w-4 h-4 bg-black rounded-sm rotate-45" />
            </div>
            <span>NextFlow</span>
          </Link>
          
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-white/70">
            <Link href="#features" className="hover:text-white transition-colors">Features</Link>
            <Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="/blog" className="hover:text-white transition-colors">Blog</Link>
            <Link href="/discord" className="hover:text-white transition-colors">Discord</Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <SignedOut>
            <Link href="/login" className="text-sm font-medium hover:text-white/80 transition-colors">
              Log in
            </Link>
            <Link 
              href="/signup" 
              className="bg-white text-black px-5 py-2 rounded-full text-sm font-semibold hover:bg-white/90 transition-all flex items-center gap-2 group"
            >
              Sign Up
              <MoveRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </SignedOut>

          <SignedIn>
            <Link 
              href="/canvas" 
              className="bg-white text-black px-5 py-2 rounded-full text-sm font-semibold hover:bg-white/90 transition-all flex items-center gap-2 group"
            >
              Launch App
              <MoveRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </div>
    </nav>
  );
};
