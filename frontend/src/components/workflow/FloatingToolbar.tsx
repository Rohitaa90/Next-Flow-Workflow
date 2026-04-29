import React, { useState } from "react";
import { 
  MousePointer2, 
  Hand, 
  Scissors,
  Workflow
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export const FloatingToolbar = () => {
  const [activeTool, setActiveTool] = useState("select");

  const tools = [
    { id: 'select', icon: <MousePointer2 size={18} />, label: 'Select', shortcut: 'S' },
    { id: 'pan', icon: <Hand size={18} />, label: 'Pan', shortcut: 'P' },
    { id: 'cut', icon: <Scissors size={18} />, label: 'Cut Connections', shortcut: 'X' },
    { id: 'presets', icon: <Workflow size={18} />, label: 'Presets', shortcut: 'T', action: true },
  ];

  const handleToolClick = (toolId: string) => {
    if (toolId === 'presets') {
      window.dispatchEvent(new CustomEvent('open-presets'));
      return;
    }
    setActiveTool(toolId);
    window.dispatchEvent(new CustomEvent('tool-change', { detail: { tool: toolId } }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-2 bg-[#1B1B1B] border border-[#2E2E2E] rounded-2xl p-2 shadow-2xl z-30"
    >
      {tools.map((tool) => (
        <motion.button
          key={tool.id}
          onClick={() => handleToolClick(tool.id)}
          className={cn(
            "p-3 rounded-lg transition-all duration-200 group relative cursor-pointer",
            tool.action
              ? "text-blue-400 hover:text-blue-300 hover:bg-blue-500/20"
              : activeTool === tool.id
              ? "bg-blue-600/30 text-blue-200 border border-blue-500/40"
              : "text-[#A3A3A3] hover:text-[#F6F6F6] hover:bg-white/5"
          )}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
        >
          {tool.icon}
          
          <div 
            className="absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1.5 bg-[#0B0B0B] border border-[#2E2E2E] text-[#F6F6F6] text-xs font-semibold rounded-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-lg"
          >
            {tool.label} <span className="text-[#737373] text-[10px] ml-1">({tool.shortcut})</span>
          </div>
        </motion.button>
      ))}
    </motion.div>
  );
};
