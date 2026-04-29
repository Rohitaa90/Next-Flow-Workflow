import React from "react";
import { Handle, Position } from "@xyflow/react";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface HandleConfig {
  id: string;
  label: string;
  type: 'input' | 'output';
  position: Position;
  dataType?: 'text' | 'image' | 'video' | 'any';
}

interface NodeWrapperProps {
  title: string;
  children: React.ReactNode;
  selected?: boolean;
  className?: string;
  icon?: React.ReactNode;
  status?: 'idle' | 'running' | 'success' | 'error';
  executionStatus?: 'idle' | 'running' | 'success' | 'error';
  handles?: HandleConfig[];
}

const dataTypeColors: Record<string, string> = {
  text: 'rgba(250, 204, 21, 1)',      // amber
  image: 'rgba(236, 72, 153, 1)',     // pink
  video: 'rgba(139, 92, 246, 1)',     // purple
  any: 'rgba(107, 114, 128, 1)',      // gray
};

export const NodeWrapper = ({ title, children, selected, className, icon, status = 'idle', executionStatus, handles }: NodeWrapperProps) => {
  const finalStatus = executionStatus || status;
  
  // If custom handles provided, use those; otherwise use default generic handles
  const customHandles = handles || [
    { id: "a", label: "Input", type: "input" as const, position: Position.Left, dataType: "any" as const },
    { id: "b", label: "Output", type: "output" as const, position: Position.Right, dataType: "any" as const },
  ];

  const inputHandles = customHandles.filter((h) => h.type === 'input');
  const outputHandles = customHandles.filter((h) => h.type === 'output');

  return (
    <div
      className={cn(
        "w-[280px] bg-[#1B1B1B]/80 backdrop-blur-2xl border-2 rounded-2xl shadow-2xl transition-all duration-300 relative",
        finalStatus === 'idle' && "border-[#2E2E2E]",
        finalStatus === 'running' && "border-yellow-400 shadow-lg shadow-yellow-400/50",
        finalStatus === 'success' && "border-green-400 shadow-lg shadow-green-400/50",
        finalStatus === 'error' && "border-red-400 shadow-lg shadow-red-400/50",
        selected && "ring-1 ring-white/10",
        className
      )}
    >
      {/* Input Handles */}
      {inputHandles.map((handle, idx) => (
        <Handle
          key={`input-${handle.id}`}
          type="target"
          position={Position.Left}
          id={handle.id}
          style={{
            backgroundColor: dataTypeColors[handle.dataType || 'any'],
            borderColor: '#1B1B1B',
            top: `${50 + idx * 30}px`,
            boxShadow: `0 0 20px ${dataTypeColors[handle.dataType || 'any'].replace('1)', '0.5)')}`,
          }}
          className="!w-6 !h-6 !border-[4px] hover:!scale-110 transition-all !-left-3 z-50 cursor-crosshair rounded-full"
          title={handle.label}
        />
      ))}

      {/* Output Handles */}
      {outputHandles.map((handle, idx) => (
        <Handle
          key={`output-${handle.id}`}
          type="source"
          position={Position.Right}
          id={handle.id}
          style={{
            backgroundColor: dataTypeColors[handle.dataType || 'any'],
            borderColor: '#1B1B1B',
            top: `${50 + idx * 30}px`,
            boxShadow: `0 0 20px ${dataTypeColors[handle.dataType || 'any'].replace('1)', '0.5)')}`,
          }}
          className="!w-6 !h-6 !border-[4px] hover:!scale-110 transition-all !-right-3 z-50 cursor-crosshair rounded-full"
          title={handle.label}
        />
      ))}
      
      <div className="flex items-center justify-between px-3 py-2.5 bg-white/5 border-b border-[#2E2E2E]">
        <div className="flex items-center gap-2">
           <div className={cn(
             "w-2 h-2 rounded-full transition-all",
             finalStatus === 'idle' ? "bg-gray-500" : 
             finalStatus === 'running' ? "bg-yellow-400 animate-pulse shadow-lg shadow-yellow-400/50" : 
             finalStatus === 'success' ? "bg-green-500 shadow-lg shadow-green-500/50" : 
             "bg-red-500 shadow-lg shadow-red-500/50"
           )} />
          {icon && <span className="text-[#A3A3A3] group-hover:text-white transition-colors">{icon}</span>}
          <span className="text-[10px] font-bold text-[#A3A3A3] uppercase tracking-[0.1em]">{title}</span>
        </div>
        <button className="p-1 hover:bg-white/10 rounded transition-colors">
          <MoreHorizontal size={14} className="text-[#737373]" />
        </button>
      </div>
      
      <div className="p-4 space-y-4">
        {children}
      </div>

    </div>
  );
};
