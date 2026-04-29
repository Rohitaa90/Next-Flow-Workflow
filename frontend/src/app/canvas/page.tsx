"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Sidebar } from "@/components/workflow/Sidebar";
import { FlowCanvasWithProvider } from "@/components/workflow/FlowCanvas";

export default function AppPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push("/login");
    }
  }, [isLoaded, isSignedIn, router]);

  if (!isLoaded) {
    return <div className="flex items-center justify-center h-screen bg-[#0B0B0B] text-white">Loading...</div>;
  }

  if (!isSignedIn) {
    return null;
  }

  return (
    <main className="flex h-screen w-screen overflow-hidden bg-[#0B0B0B] text-[#F6F6F6]">
      {/* Left Sidebar */}
      <Sidebar />

      {/* Main Workflow Canvas */}
      <div className="flex-1 relative">
        <FlowCanvasWithProvider />
      </div>
    </main>
  );
}
