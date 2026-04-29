import React, { useState } from "react";
import { useReactFlow } from '@xyflow/react';
import { NodeWrapper } from "../NodeWrapper";
import { Image as ImageIcon, Upload, X } from "lucide-react";
import { Position } from "@xyflow/react";

interface UploadImageNodeProps {
  id: string;
  data: any;
  selected?: boolean;
  executionStatus?: 'idle' | 'running' | 'success' | 'error';
  workflowId?: string | null;
  onRunNode?: () => void | Promise<void>;
}

export const UploadImageNode = React.memo(({ id, data, selected, executionStatus, workflowId, onRunNode }: UploadImageNodeProps) => {
  const [preview, setPreview] = useState<string | null>(data?.value || null);
  const [fileName, setFileName] = useState<string>("");
  const { setNodes } = useReactFlow();

  const handles = [
    { id: "image_output", label: "Image", type: "output" as const, position: Position.Right, dataType: "image" as const },
  ];

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setPreview(result);
        setFileName(file.name);

        // Save to node data
        setNodes((nodes) =>
          nodes.map((node) =>
            node.id === id
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    value: result,
                    fileName: file.name,
                    fileSize: file.size,
                  },
                }
              : node
          )
        );
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <NodeWrapper 
      title="Upload Image" 
      selected={selected} 
      icon={<ImageIcon size={14} />}
      executionStatus={executionStatus}
      handles={handles}
    >
      <div 
        className="w-full aspect-video bg-[#0B0B0B] border border-dashed border-[#404040] rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#151515] transition-colors relative overflow-hidden"
        onClick={() => document.getElementById(`image-upload-${id}`)?.click()}
      >
        {preview ? (
          <>
            <img src={preview} alt="Preview" className="w-full h-full object-cover" />
            <button
              onClick={(e) => {
                e.stopPropagation();
                setPreview(null);
                setFileName("");
                setNodes((nodes) =>
                  nodes.map((node) =>
                    node.id === id
                      ? { ...node, data: { ...node.data, value: null, fileName: "" } }
                      : node
                  )
                );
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
          id={`image-upload-${id}`}
          type="file" 
          accept="image/*" 
          className="hidden" 
          onChange={handleFileSelect}
        />
      </div>
    </NodeWrapper>
  );
});
