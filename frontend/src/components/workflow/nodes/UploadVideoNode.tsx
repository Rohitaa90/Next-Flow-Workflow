import React, { useState } from "react";
import { useReactFlow } from '@xyflow/react';
import { NodeWrapper } from "../NodeWrapper";
import { Video, Upload, X, Loader2 } from "lucide-react";
import { Position } from "@xyflow/react";

interface UploadVideoNodeProps {
  id: string;
  data: any;
  selected?: boolean;
  executionStatus?: 'idle' | 'running' | 'success' | 'error';
  workflowId?: string | null;
  onRunNode?: () => void | Promise<void>;
}

export const UploadVideoNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: UploadVideoNodeProps) => {
  const [preview, setPreview] = useState<string | null>(data?.value || null);
  const [fileName, setFileName] = useState<string>(data?.fileName || "");
  const [uploading, setUploading] = useState(false);
  const { setNodes } = useReactFlow();

  const handles = [
    { id: "video_output", label: "Video", type: "output" as const, position: Position.Right, dataType: "video" as const },
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('video/')) {
      console.error('Please select a video file');
      return;
    }

    setUploading(true);

    try {
      // Read file as base64
      const reader = new FileReader();
      
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setPreview(base64);
        setFileName(file.name);

        // Save to node data
        setNodes((nodes) =>
          nodes.map((node) =>
            node.id === id
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    value: base64,
                    fileName: file.name,
                    fileSize: file.size,
                  },
                }
              : node
          )
        );

        setUploading(false);
      };

      reader.onerror = () => {
        console.error('File read error');
        setUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error('File read error:', error);
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setFileName("");
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, value: null, fileName: "" } }
          : node
      )
    );
  };

  return (
    <NodeWrapper 
      title="Upload Video" 
      selected={selected} 
      icon={<Video size={14} />}
      executionStatus={executionStatus}
      handles={handles}
    >
      <div className="space-y-2">
        <div 
          className="w-full aspect-video bg-[#0B0B0B] border border-dashed border-[#404040] rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#151515] transition-colors relative overflow-hidden"
          onClick={() => !uploading && document.getElementById(`video-upload-${id}`)?.click()}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 size={24} className="text-blue-400 animate-spin" />
              <span className="text-[10px] text-blue-400 uppercase tracking-widest font-medium">Processing...</span>
            </div>
          ) : preview ? (
            <>
              <video src={preview} className="w-full h-full object-cover" controls={false} autoPlay muted loop />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemove();
                }}
                className="absolute top-2 right-2 p-1 bg-red-500/80 hover:bg-red-600 rounded text-white"
              >
                <X size={14} />
              </button>
              {fileName && (
                <div className="absolute bottom-0 left-0 right-0 bg-black/60 px-2 py-1 text-[10px] text-white truncate">
                  {fileName}
                </div>
              )}
            </>
          ) : (
            <>
              <Upload size={20} className="text-[#737373]" />
              <span className="text-[10px] text-[#737373] uppercase tracking-widest font-medium">Click to upload</span>
            </>
          )}
          <input 
            id={`video-upload-${id}`}
            type="file" 
            accept="video/*" 
            className="hidden" 
            onChange={handleFileSelect}
            disabled={uploading}
          />
        </div>
      </div>
    </NodeWrapper>
  );
});
