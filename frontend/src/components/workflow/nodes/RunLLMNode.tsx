import React, { useState, useEffect } from "react";
import { AdvancedNodeWrapper } from "../AdvancedNodeWrapper";
import { useReactFlow } from '@xyflow/react';
import { useToast } from "@/context/ToastContext";
import { Cpu, Send } from "lucide-react";
import { Position } from "@xyflow/react";
import { NodeErrorDisplay } from "../NodeErrorDisplay";

interface RunLLMNodeProps {
  id: string;
  data?: any;
  selected?: boolean;
  executionStatus?: 'idle' | 'running' | 'success' | 'error';
  workflowId?: string | null;
  onRunNode?: () => void | Promise<void>;
}

export const RunLLMNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: RunLLMNodeProps) => {
  const { setNodes } = useReactFlow();
  const toast = useToast();
  const [systemPrompt, setSystemPrompt] = useState(data?.systemPrompt || "");
  const [userMessage, setUserMessage] = useState(data?.userMessage || "");
  const [result, setResult] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(data?.errorMessage || null);
  const [loading, setLoading] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);

  const status = executionStatus || (loading ? "running" : errorMessage ? "error" : result ? "success" : "idle");

  const handles = [
    { id: "system_prompt", label: "System Prompt", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "user_message", label: "User Message", type: "input" as const, position: Position.Left, dataType: "text" as const },
    { id: "images", label: "Images", type: "input" as const, position: Position.Left, dataType: "image" as const },
    { id: "output", label: "Output", type: "output" as const, position: Position.Right, dataType: "text" as const },
  ];

  // Save data to node when user types
  useEffect(() => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id
          ? { ...n, data: { ...n.data, systemPrompt, userMessage } }
          : n
      )
    );
  }, [systemPrompt, userMessage, id, setNodes]);

  // Update result from execution - handle both string and object
  useEffect(() => {
    console.log(`[RunLLMNode ${id}] data.output:`, data?.output);
    if (data?.output) {
      // If output is object with 'output' property, extract it
      if (typeof data.output === 'object' && data.output.output) {
        console.log(`[RunLLMNode ${id}] Setting result from object:`, data.output.output);
        setResult(data.output.output);
      } else if (typeof data.output === 'string') {
        console.log(`[RunLLMNode ${id}] Setting result from string:`, data.output);
        setResult(data.output);
      } else {
        // Fallback: stringify object
        console.log(`[RunLLMNode ${id}] Setting result from JSON:`, data.output);
        setResult(JSON.stringify(data.output));
      }
    }
    if (data?.errorMessage) setErrorMessage(data.errorMessage);
  }, [data?.output, data?.errorMessage, id]);

  const handleExecute = async () => {
    if (!userMessage.trim()) {
      toast.error("Please enter user message");
      return;
    }

    if (onRunNode) {
      await onRunNode();
      return;
    }

    toast.error("Please use the Execute button in the toolbar to run the workflow");
  };

  const handleRetry = async () => {
    setIsRetrying(true);
    await handleExecute();
    setIsRetrying(false);
  };

  return (
    <AdvancedNodeWrapper
      title="LLM Node (Gemini)"
      selected={selected}
      icon={<Cpu size={14} />}
      handles={handles}
      result={result}
      showResult={!!result}
      status={status}
      onRunNode={onRunNode}
      isRunning={loading}
    >
      <div className="space-y-2 px-4 pb-4">
        <div onMouseDown={(e) => e.stopPropagation()}>
          <label className="text-[9px] text-[#737373] uppercase font-bold">System Prompt (Optional)</label>
          <textarea
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="You are a helpful assistant..."
            disabled={!!data?.connectedSystemPrompt}
            className="w-full mt-1 bg-[#0B0B0B] border border-[#2E2E2E] rounded p-2 text-[10px] text-[#F6F6F6] placeholder-[#404040] focus:outline-none focus:border-pink-500 min-h-[40px] resize-none disabled:opacity-50"
          />
          {data?.connectedSystemPrompt && (
            <p className="text-[8px] text-pink-400 mt-0.5">Connected from node</p>
          )}
        </div>

        <div onMouseDown={(e) => e.stopPropagation()}>
          <label className="text-[9px] text-[#737373] uppercase font-bold">User Message *</label>
          <textarea
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            placeholder="What would you like to know?"
            disabled={!!data?.connectedUserMessage}
            className="w-full mt-1 bg-[#0B0B0B] border border-[#2E2E2E] rounded p-2 text-[10px] text-[#F6F6F6] placeholder-[#404040] focus:outline-none focus:border-amber-500 min-h-[40px] resize-none disabled:opacity-50"
          />
          {data?.connectedUserMessage && (
            <p className="text-[8px] text-amber-400 mt-0.5">Connected from node</p>
          )}
        </div>

        {data?.connectedImages?.length > 0 && (
          <div className="text-[8px] text-purple-400">📸 {data.connectedImages.length} image(s) connected</div>
        )}

        <button
          onClick={handleExecute}
          disabled={loading || !userMessage.trim()}
          className="w-full mt-2 px-3 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-[9px] font-bold text-white rounded uppercase tracking-wider flex items-center justify-center gap-1.5"
        >
          <Send size={10} />
          {loading ? "Generating..." : "Execute"}
        </button>

        {errorMessage && (
          <NodeErrorDisplay error={errorMessage} onRetry={handleRetry} isRetrying={isRetrying} />
        )}

        {result && !errorMessage && (
          <div className="mt-2 p-2 bg-emerald-900/20 border border-emerald-500/30 rounded text-[9px] text-emerald-100 max-h-24 overflow-y-auto break-words">
            <p className="font-bold text-emerald-400 mb-1">OUTPUT:</p>
            <div className="whitespace-pre-wrap break-words">{result}</div>
          </div>
        )}
      </div>
    </AdvancedNodeWrapper>
  );
});
