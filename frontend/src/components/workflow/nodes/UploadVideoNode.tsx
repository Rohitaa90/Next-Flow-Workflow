import React, { useState } from "react";
import { NodeWrapper } from "../NodeWrapper";
import { Video, Upload } from "lucide-react";
import { Position } from "@xyflow/react";

export const UploadVideoNode = React.memo(({ id, selected, executionStatus, workflowId, onRunNode }: { id?: string; selected?: boolean; executionStatus?: 'idle' | 'running' | 'success' | 'error'; workflowId?: string | null; onRunNode?: () => void | Promise<void> }) => {
  const [preview, setPreview] = useState<string | null>(null);

  const handles = [
    { id: "video_output", label: "Video", type: "output" as const, position: Position.Right, dataType: "video" as const },
  ];

  return (
    <NodeWrapper 
      title="Upload Video" 
      selected={selected} 
      icon={<Video size={14} />}
      executionStatus={executionStatus}
      handles={handles}
    >
      <div 
        className="w-full aspect-video bg-[#0B0B0B] border border-dashed border-[#404040] rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#151515] transition-colors relative overflow-hidden"
        onClick={() => document.getElementById('video-upload')?.click()}
      >
        {preview ? (
          <video src={preview} className="w-full h-full object-cover" controls={false} autoPlay muted loop />
        ) : (
          <>
            <Upload size={20} className="text-[#737373]" />
            <span className="text-[10px] text-[#737373] uppercase tracking-widest font-medium">Click to upload</span>
          </>
        )}
        <input 
          id="video-upload" 
          type="file" 
          accept="video/*" 
          className="hidden" 
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPreview(URL.createObjectURL(file));
          }}
        />
      </div>
    </NodeWrapper>
  );
});
