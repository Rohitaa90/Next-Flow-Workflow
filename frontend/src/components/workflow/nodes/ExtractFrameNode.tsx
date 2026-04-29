import React, { useState } from "react";
import { AdvancedNodeWrapper } from "../AdvancedNodeWrapper";
import { Scissors } from "lucide-react";
import { Position } from "@xyflow/react";
import { useReactFlow } from "@xyflow/react";

export const ExtractFrameNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: { id: string; data?: any; selected?: boolean; executionStatus?: 'idle' | 'running' | 'success' | 'error'; workflowId?: string | null; onRunNode?: () => void | Promise<void> }) => {
  const { getEdges, setNodes } = useReactFlow();
  const [timestamp, setTimestamp] = useState(data?.timestamp || "0");
  const [result, setResult] = useState<string | null>(data?.result || null);
  const [loading, setLoading] = useState(false);

  // Detect connected inputs
  const edges = getEdges();
  const isTimestampConnected = edges.some((e) => e.target === id && e.targetHandle === "timestamp");

  // Use execution status if provided, otherwise use local loading state
  const status = executionStatus || (loading ? "running" : result ? "success" : "idle");

  const handles = [
    { id: "video_uri", label: "Video", type: "input" as const, position: Position.Left, dataType: "video" as const },
    { id: "timestamp", label: "Time", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "output", label: "Frame", type: "output" as const, position: Position.Right, dataType: "image" as const },
  ];

  const handleTimestampChange = (val: string) => {
    setTimestamp(val);
  };

  return (
    <AdvancedNodeWrapper
      title="Extract Frame"
      selected={selected}
      icon={<Scissors size={14} />}
      handles={handles}
      result={result}
      showResult={!!result}
      status={status}
      onRunNode={onRunNode}
      isRunning={loading}
    >
      <div className="space-y-3 px-3 pb-3">
        <div className="space-y-1" onMouseDown={(e) => e.stopPropagation()}>
          <label className="text-[10px] text-[#737373] uppercase font-bold">Timestamp</label>
          <input
            type="text"
            value={timestamp}
            onChange={(e) => handleTimestampChange(e.target.value)}
            disabled={isTimestampConnected}
            placeholder="0 or 50%"
            className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-xs text-[#F6F6F6] placeholder-[#404040] focus:outline-none focus:border-purple-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          />
          {isTimestampConnected && <p className="text-[8px] text-purple-400">Connected</p>}
          <span className="text-[8px] text-[#737373] italic">Seconds or percentage (e.g., "5" or "50%")</span>
        </div>
      </div>
    </AdvancedNodeWrapper>
  );
});
