import React, { useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { ChevronDown, Image as ImageIcon, Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface HandleConfig {
  id: string;
  label: string;
  type: 'input' | 'output';
  position: Position;
  dataType: 'text' | 'image' | 'video' | 'any';
}

interface AdvancedNodeWrapperProps {
  title: string;
  children: React.ReactNode;
  selected?: boolean;
  className?: string;
  icon?: React.ReactNode;
  status?: 'idle' | 'running' | 'success' | 'error';
  handles: HandleConfig[];
  result?: any;
  showResult?: boolean;
  onRunNode?: () => void | Promise<void>;
  isRunning?: boolean;
}

const dataTypeColors: Record<string, string> = {
  text: 'rgba(250, 204, 21, 1)',      // amber
  image: 'rgba(236, 72, 153, 1)',     // pink
  video: 'rgba(139, 92, 246, 1)',     // purple
  any: 'rgba(107, 114, 128, 1)',      // gray
};

const getDataTypeShadow = (dataType: string): string => {
  const shadows: Record<string, string> = {
    text: '0_0_20px_rgba(250,204,21,0.5)',
    image: '0_0_20px_rgba(236,72,153,0.5)',
    video: '0_0_20px_rgba(139,92,246,0.5)',
    any: '0_0_20px_rgba(107,114,128,0.5)',
  };
  return shadows[dataType] || shadows.any;
};

export const AdvancedNodeWrapper = ({
  title,
  children,
  selected,
  className,
  icon,
  status = 'idle',
  handles,
  result,
  showResult = false,
  onRunNode,
  isRunning = false,
}: AdvancedNodeWrapperProps) => {
  const [expanded, setExpanded] = useState(false);

  const inputHandles = handles.filter((h) => h.type === 'input');
  const outputHandles = handles.filter((h) => h.type === 'output');

  return (
    <div
      className={cn(
        "w-[320px] bg-[#1B1B1B]/80 backdrop-blur-2xl border-2 rounded-2xl shadow-2xl transition-all duration-300",
        status === 'idle' && "border-[#2E2E2E]",
        status === 'running' && "border-yellow-400 shadow-lg shadow-yellow-400/50",
        status === 'success' && "border-green-400 shadow-lg shadow-green-400/50",
        status === 'error' && "border-red-400 shadow-lg shadow-red-400/50",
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
            backgroundColor: dataTypeColors[handle.dataType],
            borderColor: '#1B1B1B',
            top: `${60 + idx * 35}px`,
            boxShadow: `0 0 20px ${dataTypeColors[handle.dataType].replace('1)', '0.5)')}`,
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
            backgroundColor: dataTypeColors[handle.dataType],
            borderColor: '#1B1B1B',
            top: `${60 + idx * 35}px`,
            boxShadow: `0 0 20px ${dataTypeColors[handle.dataType].replace('1)', '0.5)')}`,
          }}
          className="!w-6 !h-6 !border-[4px] hover:!scale-110 transition-all !-right-3 z-50 cursor-crosshair rounded-full"
          title={handle.label}
        />
      ))}

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 bg-white/5 border-b border-[#2E2E2E]">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              'w-2 h-2 rounded-full',
              status === 'idle'
                ? 'bg-gray-500'
                : status === 'running'
                  ? 'bg-yellow-400 animate-pulse'
                  : status === 'success'
                    ? 'bg-green-500'
                    : 'bg-red-500'
            )}
          />
          {icon && <span className="text-[#A3A3A3]">{icon}</span>}
          <span className="text-[10px] font-bold text-[#A3A3A3] uppercase tracking-[0.1em]">{title}</span>
        </div>
        {onRunNode && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRunNode();
            }}
            disabled={isRunning}
            title="Run this node independently"
            className="p-1.5 hover:bg-white/10 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play size={12} className={cn("text-[#A3A3A3]", isRunning && "animate-pulse text-yellow-400")} fill="currentColor" />
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">{children}</div>

      {/* Result Display - Inline */}
      {showResult && result && (
        <div className="border-t border-[#2E2E2E] p-4 bg-green-500/5 rounded-b-2xl">
          <div className="text-xs font-bold text-green-400 mb-2 uppercase tracking-wider">✓ Output</div>
          {typeof result === 'object' ? (
            <pre className="text-[10px] text-[#A3A3A3] bg-black/40 p-2 rounded overflow-auto max-h-[150px]">
              {JSON.stringify(result, null, 2)}
            </pre>
          ) : (
            <div className="text-xs text-[#F6F6F6] break-words">
              {String(result).slice(0, 200)}
              {String(result).length > 200 && '...'}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
