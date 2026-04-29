'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

interface SaveWorkflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, description: string) => Promise<void>;
  isLoading: boolean;
}

export const SaveWorkflowModal = ({ isOpen, onClose, onSave, isLoading }: SaveWorkflowModalProps) => {
  const toast = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const cleanErrorMessage = (rawError: string): string => {
    // Remove technical jargon and make user-friendly
    if (rawError.includes('401') || rawError.includes('Unauthorized')) {
      return 'Session expired. Please sign in again.';
    }
    if (rawError.includes('409') || rawError.includes('already exists')) {
      return 'A workflow with this name already exists. Please choose a different name.';
    }
    if (rawError.includes('413') || rawError.includes('too large')) {
      return 'Workflow is too large. Please simplify your workflow.';
    }
    if (rawError.includes('network') || rawError.includes('fetch')) {
      return 'Network error. Please check your connection and try again.';
    }
    // Return original if no pattern matched
    return rawError.length > 100 ? 'Failed to save workflow. Please try again.' : rawError;
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Workflow name is required');
      return;
    }

    try {
      setError(null);
      await onSave(name, description);
      toast.success('Workflow saved successfully!');
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      const rawError = err instanceof Error ? err.message : 'Failed to save workflow';
      const userMessage = cleanErrorMessage(rawError);
      setError(userMessage);
      toast.error(userMessage);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="bg-[#1B1B1B] border border-[#2E2E2E] rounded-2xl p-6 w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Save size={20} />
                Save Workflow
              </h2>
              <button
                onClick={onClose}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X size={20} className="text-[#737373]" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[#737373] uppercase mb-2 block">
                  Workflow Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Product Marketing Kit Generator"
                  className={cn(
                    'w-full bg-[#0B0B0B] border rounded-lg p-3 text-sm text-white placeholder-[#404040] focus:outline-none transition-colors',
                    error ? 'border-red-500/50 focus:border-red-500' : 'border-[#2E2E2E] focus:border-white/50'
                  )}
                  autoFocus
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#737373] uppercase mb-2 block">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what this workflow does..."
                  className="w-full bg-[#0B0B0B] border border-[#2E2E2E] rounded-lg p-3 text-sm text-white placeholder-[#404040] focus:outline-none focus:border-white/50 min-h-[100px] resize-none"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-xs text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={onClose}
                  disabled={isLoading}
                  className="flex-1 px-4 py-2 bg-[#262626] hover:bg-[#2E2E2E] text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={isLoading || !name.trim()}
                  className="flex-1 px-4 py-2 bg-white hover:bg-white/90 text-black font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <span className="animate-spin">⟳</span>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Save
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
