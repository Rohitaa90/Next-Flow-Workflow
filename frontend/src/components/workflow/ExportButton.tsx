import React from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/context/ToastContext';

interface ExportButtonProps {
  nodes: any[];
  edges: any[];
  workflowName?: string;
  workflowDescription?: string;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  nodes,
  edges,
  workflowName,
  workflowDescription,
}) => {
  const toast = useToast();

  const handleExport = () => {
    try {
      if (nodes.length === 0) {
        toast.error('No nodes to export');
        return;
      }

      const workflowData = {
        name: workflowName || 'Untitled Workflow',
        description: workflowDescription || '',
        nodes: nodes.map(node => ({
          id: node.id,
          type: node.type,
          position: node.position,
          data: node.data,
        })),
        edges: edges.map(edge => ({
          id: edge.id,
          source: edge.source,
          target: edge.target,
          sourceHandle: edge.sourceHandle,
          targetHandle: edge.targetHandle,
        })),
        exportedAt: new Date().toISOString(),
        version: '1.0',
      };

      const jsonString = JSON.stringify(workflowData, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const link = document.createElement('a');
      link.href = url;
      const fileName = `${workflowName?.replace(/[^a-z0-9]/gi, '-').toLowerCase() || 'workflow'}-${Date.now()}.json`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success('Workflow exported successfully!');
    } catch (error) {
      console.error('Export error:', error);
      toast.error('Failed to export workflow');
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={nodes.length === 0}
      className="px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-bold text-xs rounded-lg hover:from-green-500 hover:to-emerald-500 cursor-pointer transition-all shadow-lg uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
      title="Export workflow as JSON file"
    >
      <Download size={14} />
      Export JSON
    </button>
  );
};
