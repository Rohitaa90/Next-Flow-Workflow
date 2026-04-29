import React from "react";
import { Copy, Trash2, Layers, Download, Play } from "lucide-react";

interface NodeContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

export const NodeContextMenu = ({ x, y, onClose, onDelete, onDuplicate }: NodeContextMenuProps) => {
  return (
    <div 
      className="fixed z-[100] bg-[#1B1B1B] border border-[#2E2E2E] rounded-xl shadow-2xl p-1.5 min-w-[160px] backdrop-blur-xl"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <button 
        onClick={() => { onDuplicate(); onClose(); }}
        className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#A3A3A3] hover:text-white hover:bg-white/5 rounded-lg transition-colors group"
      >
        <Copy size={14} className="group-hover:text-white" />
        <span>Duplicate Node</span>
      </button>
      
      <button 
        className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#A3A3A3] hover:text-white hover:bg-white/5 rounded-lg transition-colors group"
      >
        <Play size={14} className="group-hover:text-white" />
        <span>Run From Here</span>
      </button>

      <button 
        className="w-full flex items-center gap-3 px-3 py-2 text-xs text-[#A3A3A3] hover:text-white hover:bg-white/5 rounded-lg transition-colors group"
      >
        <Download size={14} className="group-hover:text-white" />
        <span>Export Node JSON</span>
      </button>

      <div className="h-[1px] bg-[#2E2E2E] my-1 mx-1" />

      <button 
        onClick={() => { onDelete(); onClose(); }}
        className="w-full flex items-center gap-3 px-3 py-2 text-xs text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
      >
        <Trash2 size={14} />
        <span>Delete Node</span>
      </button>
    </div>
  );
};
