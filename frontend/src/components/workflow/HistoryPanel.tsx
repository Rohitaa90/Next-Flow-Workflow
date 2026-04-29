'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, CheckCircle, XCircle, Loader, History, RotateCcw } from 'lucide-react';
import { useAuth } from '@clerk/nextjs';
import { useToast } from '@/context/ToastContext';
import { workflowsApi } from '@/lib/api';
import { cn } from '@/lib/utils';

interface HistoryEntry {
  id: string;
  workflowId: string;
  status: 'pending' | 'running' | 'success' | 'failed' | 'partial';
  results?: Record<string, any>;
  errors?: Record<string, string>;
  startedAt: string;
  completedAt?: string;
  duration?: number;
  errorMessage?: string;
  nodeResults?: any[];
  createdAt?: string;
  startTime?: string;
  endTime?: string;
}

interface HistoryPanelProps {
  isOpen: boolean;
  onClose: () => void;
  workflowId: string;
  onRetry?: (runId: string) => Promise<void>;
}

export const HistoryPanel = ({ isOpen, onClose, workflowId, onRetry }: HistoryPanelProps) => {
  const { getToken } = useAuth();
  const toast = useToast();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [selectedRun, setSelectedRun] = useState<HistoryEntry | null>(null);

  useEffect(() => {
    if (isOpen && workflowId) {
      loadHistory();
    }
  }, [isOpen, workflowId]);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const token = await getToken();
      if (!token) {
        toast.error('Not authenticated - please sign in');
        return;
      }

      console.log('[History] Loading history for workflow:', workflowId);
      const response = await workflowsApi.history(workflowId, page, 10, token);
      
      console.log('[History] API Response:', response);

      if (response.success && response.data) {
        // Backend returns { runs: [], pagination: {} }
        const data = response.data as any;
        const runsData = data?.runs || [];
        
        if (!Array.isArray(runsData)) {
          console.error('[History] Runs data is not an array:', runsData);
          toast.error('Invalid history format');
          setHistory([]);
          return;
        }

        console.log('[History] Found', runsData.length, 'runs');

        const mappedRuns = runsData.map((run: any) => {
          console.log('[History] Processing run:', run.id, 'Status:', run.status);
          return {
            id: run.id,
            workflowId: run.workflowId,
            status: run.status || 'pending',
            startedAt: run.startTime,
            completedAt: run.endTime,
            duration: run.duration,
            errorMessage: run.errorMessage,
            nodeResults: run.nodeResults || [],
            results: {},
            errors: {},
          };
        });

        setHistory(mappedRuns);
        
        if (mappedRuns.length === 0) {
          toast.info('No execution history yet');
        }
      } else {
        const errorMsg = response.error || 'Failed to load history';
        console.error('[History] Error:', errorMsg);
        toast.error(errorMsg);
        setHistory([]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load history';
      console.error('[History] Exception:', err);
      toast.error(message);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = async () => {
    if (!selectedRun || !onRetry) return;
    
    try {
      setRetrying(selectedRun.id);
      toast.info('Retrying workflow execution...');
      await onRetry(selectedRun.id);
      toast.success('Workflow re-executed successfully!');
      // Reload history to show the new run
      setTimeout(() => {
        loadHistory();
        setSelectedRun(null);
      }, 1500);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to retry workflow';
      toast.error(message);
    } finally {
      setRetrying(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-400" />;
      case 'running':
        return <Loader className="w-4 h-4 text-yellow-400 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-900/20 border-green-500/20';
      case 'failed':
        return 'bg-red-900/20 border-red-500/20';
      case 'running':
        return 'bg-yellow-900/20 border-yellow-500/20';
      default:
        return 'bg-gray-900/20 border-gray-500/20';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const formatDuration = (start: string, end?: string) => {
    const startTime = new Date(start).getTime();
    const endTime = end ? new Date(end).getTime() : Date.now();
    const durationMs = endTime - startTime;
    const seconds = Math.round(durationMs / 1000);
    
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.round(seconds / 60);
    return `${minutes}m`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 400 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 400 }}
          transition={{ duration: 0.3 }}
          className="fixed right-0 top-0 h-full w-96 bg-gradient-to-b from-[#1B1B1B] to-[#0F0F0F] border-l border-[#2E2E2E] z-40 shadow-2xl flex flex-col"
        >
          {/* Header */}
          <motion.div 
            className="flex items-center justify-between p-6 border-b border-[#2E2E2E] bg-gradient-to-r from-[#1B1B1B] via-[#1B1B1B] to-[#252525]/30"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div>
              <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
                <History size={20} className="text-blue-400" />
                Execution History
              </h2>
              <p className="text-xs text-[#737373] mt-1 font-medium">View past workflow runs</p>
            </div>
            <motion.button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-all group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <X size={18} className="text-[#A3A3A3] group-hover:text-white transition-colors" />
            </motion.button>
          </motion.div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading && !history.length ? (
              <motion.div 
                className="flex flex-col items-center justify-center h-40 gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
                  <Loader className="w-8 h-8 text-blue-400" />
                </motion.div>
                <p className="text-[#737373] text-sm">Loading history...</p>
              </motion.div>
            ) : history.length === 0 ? (
              <motion.div 
                className="flex flex-col items-center justify-center h-40 text-[#737373]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <History className="w-12 h-12 text-[#2E2E2E] mb-3" />
                <p className="text-sm font-medium">No executions yet</p>
                <p className="text-xs text-[#404040]">Run a workflow to see history</p>
              </motion.div>
            ) : (
              <motion.div layout>
                {history.map((entry, index) => (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => setSelectedRun(entry)}
                    whileHover={{ scale: 1.02, x: 4 }}
                    className={cn(
                      "p-4 rounded-xl border cursor-pointer transition-all group",
                      getStatusColor(entry.status),
                      selectedRun?.id === entry.id && "ring-2 ring-blue-500/50 border-blue-500/50"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <motion.div 
                        className="mt-1"
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: index * 0.05 + 0.1 }}
                      >
                        {getStatusIcon(entry.status)}
                      </motion.div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-white capitalize group-hover:text-blue-300 transition-colors">
                            {entry.status === 'success' ? 'Completed' : entry.status === 'running' ? 'Running' : entry.status === 'failed' ? 'Failed' : 'Pending'}
                          </p>
                          <span className="text-xs text-[#737373] group-hover:text-[#A3A3A3] font-semibold bg-white/5 px-2 py-1 rounded-md">
                            {formatDuration(entry.startedAt, entry.completedAt)}
                          </span>
                        </div>
                        <p className="text-xs text-[#737373] mt-2 font-medium">
                          {formatDate(entry.startedAt)}
                        </p>
                        
                        {/* Result summary */}
                        {entry.nodeResults && entry.nodeResults.length > 0 && (
                          <motion.div 
                            className="mt-3 flex flex-wrap gap-2"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: index * 0.05 + 0.2 }}
                          >
                            {entry.nodeResults.slice(0, 2).map((result, idx) => (
                              <span key={idx} className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-1 rounded-md font-semibold">
                                {result.nodeId}
                              </span>
                            ))}
                            {entry.nodeResults.length > 2 && (
                              <span className="text-[10px] bg-white/5 text-[#A3A3A3] px-2 py-1 rounded-md font-semibold">
                                +{entry.nodeResults.length - 2} more
                              </span>
                            )}
                          </motion.div>
                        )}

                        {/* Error summary */}
                        {entry.errorMessage && (
                          <motion.div 
                            className="mt-2 text-xs text-red-400 font-semibold"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                          >
                            <p className="flex items-center gap-1">
                              <XCircle size={12} />
                              {entry.errorMessage.substring(0, 40)}...
                            </p>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Selected Run Details */}
          <AnimatePresence>
            {selectedRun && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ duration: 0.3 }}
                className="border-t border-[#2E2E2E] p-4 bg-gradient-to-t from-[#0F0F0F] to-transparent max-h-72 overflow-y-auto space-y-4"
              >
                <div>
                  <p className="text-[10px] text-[#737373] uppercase font-black tracking-widest mb-2">Status</p>
                  <p className="text-sm text-white font-bold capitalize flex items-center gap-2">
                    {getStatusIcon(selectedRun.status)}
                    <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                      {selectedRun.status === 'success' ? 'Completed Successfully' : selectedRun.status === 'running' ? 'Currently Running' : selectedRun.status === 'failed' ? 'Failed' : 'Pending'}
                    </span>
                  </p>
                </div>

                <div>
                  <p className="text-[10px] text-[#737373] uppercase font-black tracking-widest mb-2">Duration</p>
                  <p className="text-sm text-[#A3A3A3] font-semibold">
                    {formatDuration(selectedRun.startedAt, selectedRun.completedAt)}
                  </p>
                </div>

                {selectedRun.errorMessage && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-3"
                  >
                    <p className="text-xs text-red-400 uppercase font-black tracking-widest">Error Details</p>
                    <p className="text-xs text-red-300 p-3 bg-red-900/30 border border-red-500/30 rounded-lg font-mono">
                      {selectedRun.errorMessage}
                    </p>
                    {selectedRun.status === 'failed' && onRetry && (
                      <motion.button
                        onClick={handleRetry}
                        disabled={retrying === selectedRun.id}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full px-4 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white text-xs font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 uppercase tracking-widest"
                      >
                        <motion.div
                          animate={retrying === selectedRun.id ? { rotate: 360 } : { rotate: 0 }}
                          transition={{ duration: 1, repeat: retrying === selectedRun.id ? Infinity : 0 }}
                        >
                          <RotateCcw size={14} />
                        </motion.div>
                        {retrying === selectedRun.id ? 'Retrying...' : 'RetryExecution'}
                      </motion.button>
                    )}
                  </motion.div>
                )}

                {/* Node Results */}
                {selectedRun.nodeResults && selectedRun.nodeResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <p className="text-[10px] text-[#737373] uppercase font-black tracking-widest mb-2">
                      Nodes Executed ({selectedRun.nodeResults.length})
                    </p>
                    <div className="space-y-2">
                      {selectedRun.nodeResults.map((result: any, idx: number) => (
                        <motion.div 
                          key={idx}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="text-xs p-3 bg-white/5 border border-[#2E2E2E] rounded-lg hover:bg-white/10 transition-all"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-base">{result.statusIcon || '○'}</span>
                              <div>
                                <p className="font-bold text-[#F6F6F6]">{result.nodeType || result.nodeId}</p>
                                <p className="text-[10px] text-[#737373] mt-0.5">{result.nodeId}</p>
                              </div>
                            </div>
                            <span className="text-[10px] font-semibold text-blue-400 bg-blue-500/20 px-2 py-1 rounded">
                              {result.durationText || '-'}
                            </span>
                          </div>
                          
                          {/* Output Preview */}
                          {result.outputPreview && (
                            <div className="mt-2 pt-2 border-t border-[#2E2E2E]">
                              <p className="text-[9px] text-[#737373] uppercase font-bold mb-1">Output</p>
                              <p className="text-[11px] text-[#A3A3A3] font-mono bg-black/30 p-2 rounded">
                                {result.outputPreview}
                              </p>
                            </div>
                          )}
                          
                          {/* Error Message */}
                          {result.errorMessage && (
                            <div className="mt-2 pt-2 border-t border-red-500/20">
                              <p className="text-[9px] text-red-400 uppercase font-bold mb-1">Error</p>
                              <p className="text-[11px] text-red-300 font-mono bg-red-900/20 p-2 rounded">
                                {result.errorMessage}
                              </p>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
