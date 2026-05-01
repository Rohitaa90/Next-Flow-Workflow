import React, { useState } from "react";
import { useReactFlow } from '@xyflow/react';
import { useAuth } from '@clerk/nextjs';
import { NodeWrapper } from "../NodeWrapper";
import { Image as ImageIcon, Upload, X, Loader2, AlertCircle } from "lucide-react";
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
  const [fileName, setFileName] = useState<string>(data?.fileName || "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { setNodes } = useReactFlow();
  const { getToken } = useAuth();

  const handles = [
    { id: "image_output", label: "Image", type: "output" as const, position: Position.Right, dataType: "image" as const },
  ];

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select an image file');
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      // Read file as base64
      const reader = new FileReader();
      
      reader.onload = async (event) => {
        const base64 = event.target?.result as string;
        setPreview(base64);
        setFileName(file.name);

        try {
          // Try to upload to backend
          const token = await getToken();
          
          console.log('[Upload] Attempting upload to backend...');
          
          const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
          const response = await fetch(`${apiUrl}/api/upload`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify({
              file: base64,
              fileName: file.name,
              fileType: file.type,
            }),
          });

          console.log('[Upload] Response status:', response.status);

          if (!response.ok) {
            const errorText = await response.text();
            console.error('[Upload] Backend error:', errorText);
            throw new Error(`Upload failed: ${response.status}`);
          }

          const result = await response.json();
          console.log('[Upload] Success:', result);
          
          const imageUrl = result.data?.url || base64;

          // Save to node data
          setNodes((nodes) =>
            nodes.map((node) =>
              node.id === id
                ? {
                    ...node,
                    data: {
                      ...node.data,
                      value: imageUrl,
                      fileName: file.name,
                      fileSize: file.size,
                      provider: result.data?.provider || 'local',
                    },
                  }
                : node
            )
          );

          setUploadError(null);
        } catch (uploadError) {
          console.error('[Upload] Error:', uploadError);
          
          // Fallback to base64 if upload fails
          console.log('[Upload] Using base64 fallback');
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
                      provider: 'local',
                    },
                  }
                : node
            )
          );
          
          setUploadError('Cloud upload failed, using local storage');
        } finally {
          setUploading(false);
        }
      };

      reader.onerror = () => {
        console.error('[Upload] File read error');
        setUploadError('Failed to read file');
        setUploading(false);
      };

      reader.readAsDataURL(file);
    } catch (error) {
      console.error('[Upload] File read error:', error);
      setUploadError('Failed to read file');
      setUploading(false);
    }
  };

  const handleRemove = () => {
    setPreview(null);
    setFileName("");
    setUploadError(null);
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, value: null, fileName: "", provider: null } }
          : node
      )
    );
  };

  return (
    <NodeWrapper 
      title="Upload Image" 
      selected={selected} 
      icon={<ImageIcon size={14} />}
      executionStatus={executionStatus}
      handles={handles}
    >
      <div className="space-y-2">
        <div 
          className="w-full aspect-video bg-[#0B0B0B] border border-dashed border-[#404040] rounded-lg flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#151515] transition-colors relative overflow-hidden"
          onClick={() => !uploading && document.getElementById(`image-upload-${id}`)?.click()}
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 size={24} className="text-blue-400 animate-spin" />
              <span className="text-[10px] text-blue-400 uppercase tracking-widest font-medium">Uploading...</span>
            </div>
          ) : preview ? (
            <>
              <img src={preview} alt="Preview" className="w-full h-full object-cover" />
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
                  {data?.provider && (
                    <span className="ml-2 text-green-400">
                      ({data.provider === 'transloadit' ? '☁️ Cloud' : '💾 Local'})
                    </span>
                  )}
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
            disabled={uploading}
          />
        </div>
        
        {uploadError && (
          <div className="flex items-center gap-2 p-2 bg-yellow-500/10 border border-yellow-500/30 rounded text-[9px] text-yellow-400">
            <AlertCircle size={12} />
            <span>{uploadError}</span>
          </div>
        )}
      </div>
    </NodeWrapper>
  );
});
