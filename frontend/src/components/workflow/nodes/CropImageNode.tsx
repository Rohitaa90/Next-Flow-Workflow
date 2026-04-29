import React, { useState } from "react";
import { AdvancedNodeWrapper } from "../AdvancedNodeWrapper";
import { Crop } from "lucide-react";
import { Position } from "@xyflow/react";
import { useReactFlow } from "@xyflow/react";

export const CropImageNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: { id: string; data?: any; selected?: boolean; executionStatus?: 'idle' | 'running' | 'success' | 'error'; workflowId?: string | null; onRunNode?: () => void | Promise<void> }) => {
  const { getEdges, setNodes } = useReactFlow();
  const [xPercent, setXPercent] = useState(data?.xPercent || 0);
  const [yPercent, setYPercent] = useState(data?.yPercent || 0);
  const [widthPercent, setWidthPercent] = useState(data?.widthPercent || 100);
  const [heightPercent, setHeightPercent] = useState(data?.heightPercent || 100);
  const [result, setResult] = useState<string | null>(data?.result || null);
  const [loading, setLoading] = useState(false);

  // Detect connected inputs
  const edges = getEdges();
  const connectedInputs = {
    x_percent: edges.some((e) => e.target === id && e.targetHandle === "x_percent"),
    y_percent: edges.some((e) => e.target === id && e.targetHandle === "y_percent"),
    width_percent: edges.some((e) => e.target === id && e.targetHandle === "width_percent"),
    height_percent: edges.some((e) => e.target === id && e.targetHandle === "height_percent"),
  };

  // Use execution status if provided, otherwise use local loading state
  const status = executionStatus || (loading ? "running" : result ? "success" : "idle");

  const handles = [
    { id: "image_uri", label: "Image", type: "input" as const, position: Position.Left, dataType: "image" as const },
    { id: "x_percent", label: "X %", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "y_percent", label: "Y %", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "width_percent", label: "W %", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "height_percent", label: "H %", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "output", label: "Cropped", type: "output" as const, position: Position.Right, dataType: "image" as const },
  ];

  // Simple state updates - save happens via useEffect debounce
  const handleXChange = (val: number) => {
    setXPercent(val);
  };

  const handleYChange = (val: number) => {
    setYPercent(val);
  };

  const handleWidthChange = (val: number) => {
    setWidthPercent(val);
  };

  const handleHeightChange = (val: number) => {
    setHeightPercent(val);
  };

  return (
    <AdvancedNodeWrapper
      title="Crop Image"
      selected={selected}
      icon={<Crop size={14} />}
      handles={handles}
      result={result}
      showResult={!!result}
      status={status}
      onRunNode={onRunNode}
      isRunning={loading}
    >
      <div className="space-y-3 px-3 pb-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-[10px] text-[#737373] uppercase font-bold">X %</label>
            <input
              type="number"
              value={xPercent}
              onChange={(e) => handleXChange(Number(e.target.value))}
              disabled={connectedInputs.x_percent}
              min="0"
              max="100"
              className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-xs text-[#F6F6F6] focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            />
            {connectedInputs.x_percent && <p className="text-[8px] text-amber-400">Connected</p>}
          </div>
          <div className="space-y-1" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-[10px] text-[#737373] uppercase font-bold">Y %</label>
            <input
              type="number"
              value={yPercent}
              onChange={(e) => handleYChange(Number(e.target.value))}
              disabled={connectedInputs.y_percent}
              min="0"
              max="100"
              className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-xs text-[#F6F6F6] focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            />
            {connectedInputs.y_percent && <p className="text-[8px] text-amber-400">Connected</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-[10px] text-[#737373] uppercase font-bold">Width %</label>
            <input
              type="number"
              value={widthPercent}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              disabled={connectedInputs.width_percent}
              min="0"
              max="100"
              className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-xs text-[#F6F6F6] focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            />
            {connectedInputs.width_percent && <p className="text-[8px] text-amber-400">Connected</p>}
          </div>
          <div className="space-y-1" onMouseDown={(e) => e.stopPropagation()}>
            <label className="text-[10px] text-[#737373] uppercase font-bold">Height %</label>
            <input
              type="number"
              value={heightPercent}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              disabled={connectedInputs.height_percent}
              min="0"
              max="100"
              className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-xs text-[#F6F6F6] focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
            />
            {connectedInputs.height_percent && <p className="text-[8px] text-amber-400">Connected</p>}
          </div>
        </div>
      </div>
    </AdvancedNodeWrapper>
  );
});
