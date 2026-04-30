import React, { useState } from "react";
import { NodeWrapper } from "../NodeWrapper";
import { Type } from "lucide-react";
import { useReactFlow } from "@xyflow/react";
import { Position } from "@xyflow/react";

export const TextNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: { id: string; data?: any; selected?: boolean; executionStatus?: 'idle' | 'running' | 'success' | 'error'; workflowId?: string | null; onRunNode?: () => void | Promise<void> }) => {
  const [value, setValue] = useState(data?.value || "");
  const { setNodes } = useReactFlow();

  const handles = [
    { id: "text_output", label: "Text", type: "output" as const, position: Position.Right, dataType: "text" as const },
  ];

  const handleChange = (newValue: string) => {
    setValue(newValue);
    // Save to node data
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, value: newValue } } : n
      )
    );
  };

  return (
    <NodeWrapper 
      title="Text Input" 
      selected={selected} 
      icon={<Type size={14} />} 
      executionStatus={executionStatus}
      handles={handles}
    >
      <textarea
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-2 text-sm text-[#F6F6F6] placeholder-[#737373] focus:outline-none focus:border-[#A3A3A3] min-h-[100px] resize-none"
        placeholder="Enter text here..."
      />
    </NodeWrapper>
  );
});
