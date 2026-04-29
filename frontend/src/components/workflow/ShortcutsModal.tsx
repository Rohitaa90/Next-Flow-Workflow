import React from "react";
import { X } from "lucide-react";
import { motion } from "framer-motion";

interface ShortcutItemProps {
  label: string;
  keys: string[];
}

const ShortcutItem = ({ label, keys }: ShortcutItemProps) => (
  <div className="flex items-center justify-between py-2.5">
    <span className="text-[#A3A3A3] text-sm">{label}</span>
    <div className="flex gap-1.5">
      {keys.map((key, i) => (
        <span key={i} className="px-2 py-1 bg-[#262626] border border-[#333] rounded text-[10px] font-bold text-[#F6F6F6] min-w-[24px] text-center shadow-sm">
          {key}
        </span>
      ))}
    </div>
  </div>
);

const SectionTitle = ({ title }: { title: string }) => (
  <h3 className="text-white text-xs font-bold uppercase tracking-widest mt-6 mb-2 border-b border-[#2E2E2E] pb-2">
    {title}
  </h3>
);

export const ShortcutsModal = ({ onClose }: { onClose: () => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="w-full max-w-md bg-[#111] border border-[#222] rounded-[24px] shadow-3xl overflow-hidden relative max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button 
          onClick={onClose}
          className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-full transition-colors z-10"
        >
          <X size={18} className="text-[#737373]" />
        </button>

        <div className="p-8 pb-4 shrink-0">
          <h2 className="text-xl font-bold text-white tracking-tight">Keyboard Shortcuts</h2>
          <p className="text-[#737373] text-xs mt-1">Quickly navigate and create with these shortcuts.</p>
        </div>

        <div className="px-8 pb-8 overflow-y-auto custom-scrollbar">
          <SectionTitle title="General" />
          <ShortcutItem label="Undo" keys={["Ctrl", "Z"]} />
          <ShortcutItem label="Redo" keys={["Ctrl", "Shift", "Z"]} />
          <ShortcutItem label="Save" keys={["Ctrl", "S"]} />
          <ShortcutItem label="Select all" keys={["Ctrl", "A"]} />
          <ShortcutItem label="Deselect all" keys={["Esc"]} />
          <ShortcutItem label="Pan canvas" keys={["Space", "Drag"]} />
          <ShortcutItem label="Cut edges (Scissor)" keys={["X", "Drag"]} />

          <SectionTitle title="Node Creation" />
          <ShortcutItem label="New node" keys={["N"]} />
          <ShortcutItem label="Image node" keys={["I"]} />
          <ShortcutItem label="Video node" keys={["V"]} />
          <ShortcutItem label="LLM node" keys={["L"]} />
          <ShortcutItem label="Enhance node" keys={["E"]} />

          <SectionTitle title="Node Operations" />
          <ShortcutItem label="Copy" keys={["Ctrl", "C"]} />
          <ShortcutItem label="Paste" keys={["Ctrl", "V"]} />
          <ShortcutItem label="Duplicate" keys={["Ctrl", "D"]} />
          <ShortcutItem label="Group nodes" keys={["Ctrl", "G"]} />
          
          <SectionTitle title="Execution" />
          <ShortcutItem label="Run workflow/node" keys={["Ctrl", "Enter"]} />

          <SectionTitle title="View" />
          <ShortcutItem label="Zoom in" keys={["+", "or", "="]} />
          <ShortcutItem label="Zoom out" keys={["-"]} />
        </div>
      </motion.div>
    </motion.div>
  );
};
