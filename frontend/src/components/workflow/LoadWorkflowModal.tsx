'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader, Check, Trash2 } from 'lucide-react';
import { useAuth } from '@clerk/nextjs';
import { workflowsApi } from '@/lib/api';

interface Workflow {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
}

interface LoadWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (workflow: Workflow) => void;
}

export const LoadWorkflowModal = ({ isOpen, onClose, onLoad }: LoadWorkflowModalProps) => {
  const { getToken } = useAuth();
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadWorkflows();
    }
  }, [isOpen]);

  const loadWorkflows = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      const response = await workflowsApi.list(token);
      if (response.success) {
        setWorkflows((response.data as any) || []);
      } else {
        setError('Failed to load workflows');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workflows');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this workflow?')) return;

    try {
      const token = await getToken();
      if (!token) throw new Error('Not authenticated');

      const response = await workflowsApi.delete(id, token);
      if (response.success) {
        setWorkflows(workflows.filter(w => w.id !== id));
      } else {
        setError('Failed to delete workflow');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1B1B1B] border border-[#2E2E2E] rounded-xl w-full max-w-2xl max-h-[80vh] overflow-hidden shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-[#2E2E2E]">
              <div>
                <h2 className="text-lg font-bold text-[#F6F6F6]">Load Workflow</h2>
                <p className="text-xs text-[#737373] mt-1">Select a saved workflow</p>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-[#262626] rounded-lg transition-all"
              >
                <X size={18} className="text-[#737373]" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {loading ? (
                <div className="flex items-center justify-center h-40">
                  <Loader className="w-6 h-6 animate-spin text-[#A3A3A3]" />
                </div>
              ) : error ? (
                <div className="p-4 bg-red-900/20 border border-red-500/20 rounded-lg">
                  <p className="text-sm text-red-400">{error}</p>
                  <button
                    onClick={loadWorkflows}
                    className="mt-2 px-3 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition"
                  >
                    Retry
                  </button>
                </div>
              ) : workflows.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-[#737373]">
                  <p>No saved workflows yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {workflows.map((workflow) => (
                    <motion.div
                      key={workflow.id}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => {
                        onLoad(workflow);
                        onClose();
                      }}
                      className="p-4 bg-[#262626] border border-[#2E2E2E] rounded-lg cursor-pointer hover:border-[#A3A3A3]/50 transition-all group"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-[#F6F6F6] group-hover:text-white truncate">
                            {workflow.name}
                          </h3>
                          {workflow.description && (
                            <p className="text-xs text-[#737373] mt-1 line-clamp-2">
                              {workflow.description}
                            </p>
                          )}
                          <p className="text-[10px] text-[#404040] mt-2">
                            {new Date(workflow.createdAt).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={(e) => handleDelete(workflow.id, e)}
                          className="p-2 hover:bg-red-500/20 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={14} className="text-red-400" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {!loading && workflows.length > 0 && (
              <div className="border-t border-[#2E2E2E] p-4 flex gap-2">
                <button
                  onClick={onClose}
                  className="flex-1 px-4 py-2 bg-[#262626] text-[#F6F6F6] rounded-lg hover:bg-[#333333] transition-all"
                >
                  Cancel
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
