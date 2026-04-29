'use client';

import React, { useState, useEffect } from "react";
import { X, Sparkles, Loader2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@clerk/nextjs";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface Preset {
  id: string;
  name: string;
  description: string;
  category: string;
  createdAt: string;
}

interface PresetsModalProps {
  onClose: () => void;
  onSelectPreset?: (preset: any) => void;
}

export const PresetsModal: React.FC<PresetsModalProps> = ({ onClose, onSelectPreset }) => {
  const { getToken } = useAuth();
  const [presets, setPresets] = useState<Preset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  useEffect(() => {
    fetchPresets();
  }, []);

  const fetchPresets = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = await getToken();
      
      const response = await fetch(`${API_URL}/api/presets`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error("Failed to fetch presets");
      const result = await response.json();
      const presetsData = Array.isArray(result) ? result : result.data || [];
      setPresets(presetsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load presets");
      console.error("Error fetching presets:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = async (preset: Preset) => {
    try {
      setSelectedPreset(preset.id);
      const token = await getToken();
      
      const response = await fetch(`${API_URL}/api/presets/${preset.id}`, {
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      if (!response.ok) {
        console.error(`HTTP Error: ${response.status} ${response.statusText}`);
        throw new Error(`Failed to load preset (HTTP ${response.status})`);
      }
      
      const result = await response.json();
      console.log('Preset response:', result);
      
      // Handle both response formats: { success: true, data: {...} } and direct preset object
      const presetData = result.data || result;
      
      if (!presetData || !presetData.nodes) {
        throw new Error("Invalid preset format - missing nodes");
      }
      
      if (onSelectPreset) {
        // Transform the preset data to match expected format
        onSelectPreset({
          title: presetData.name,
          workflowTemplate: {
            nodes: presetData.nodes || [],
            edges: presetData.edges || [],
          }
        });
      }
      
      setTimeout(() => onClose(), 300);
    } catch (err) {
      console.error("Error loading preset:", err);
      setError(err instanceof Error ? err.message : "Failed to load preset");
    } finally {
      setSelectedPreset(null);
    }
  };

  const getPresetIcon = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'marketing':
        return <Sparkles size={24} className="text-blue-400" />;
      case 'video':
        return <Sparkles size={24} className="text-purple-400" />;
      case 'templates':
        return <Sparkles size={24} className="text-indigo-400" />;
      default:
        return <Sparkles size={24} className="text-blue-400" />;
    }
  };

  const getPresetColor = (category: string) => {
    switch (category?.toLowerCase()) {
      case 'marketing':
        return 'from-blue-600 to-blue-700';
      case 'video':
        return 'from-purple-600 to-purple-700';
      case 'templates':
        return 'from-indigo-600 to-indigo-700';
      default:
        return 'from-blue-600 to-indigo-700';
    }
  };

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/50 backdrop-blur-md"
        onClick={onClose}
      >
        <motion.div 
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="w-full max-w-4xl bg-gradient-to-b from-[#1B1B1B] to-[#0F0F0F] border border-[#2E2E2E] rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="relative px-8 pt-8 pb-6 border-b border-[#2E2E2E] bg-gradient-to-r from-[#1B1B1B] via-[#1B1B1B] to-[#252525]/30">
            <motion.button 
              onClick={onClose}
              className="absolute top-6 right-6 p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-all group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <X size={20} className="text-[#A3A3A3] group-hover:text-white" />
            </motion.button>

            <h2 className="text-3xl font-black text-white tracking-tight">Workflow Templates</h2>
            <p className="text-[#737373] text-sm mt-2 font-medium">Choose a template to jumpstart your workflow</p>
          </div>

          {/* Content */}
          <div className="px-8 py-10 max-h-[70vh] overflow-y-auto">
            {loading ? (
              <motion.div 
                className="flex flex-col items-center justify-center py-20 gap-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>
                  <Loader2 size={40} className="text-blue-400" />
                </motion.div>
                <p className="text-[#737373] text-sm font-medium">Loading templates...</p>
              </motion.div>
            ) : error ? (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-4 p-6 bg-red-900/20 border border-red-800/50 rounded-xl"
              >
                <AlertCircle className="text-red-400 flex-shrink-0" size={24} />
                <div>
                  <p className="text-red-300 font-semibold">Failed to load templates</p>
                  <p className="text-red-400/70 text-sm">{error}</p>
                </div>
              </motion.div>
            ) : presets.length === 0 ? (
              <div className="text-center py-20">
                <Sparkles size={48} className="text-[#2E2E2E] mx-auto mb-4" />
                <p className="text-[#737373] text-lg font-medium">No templates available</p>
                <p className="text-[#404040] text-sm mt-2">Create your first workflow from scratch</p>
              </div>
            ) : (
              <motion.div 
                layout
                className="grid grid-cols-1 md:grid-cols-2 gap-6"
              >
                {presets.map((preset, index) => (
                  <motion.button
                    key={preset.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    onClick={() => handleSelectPreset(preset)}
                    disabled={selectedPreset !== null}
                    className={cn(
                      "group relative p-6 rounded-xl border-2 border-[#2E2E2E] transition-all duration-300",
                      "bg-gradient-to-br from-[#1B1B1B] to-[#151515] hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20",
                      "disabled:opacity-50 disabled:cursor-not-allowed text-left",
                      selectedPreset === preset.id && "border-blue-500/50 bg-gradient-to-br from-blue-500/10 to-blue-600/10 shadow-lg shadow-blue-500/20"
                    )}
                    whileHover={{ scale: 1.02, y: -4 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Icon Background */}
                    <motion.div 
                      className={cn(
                        "absolute -top-3 -right-3 p-3 rounded-full shadow-lg group-hover:shadow-xl transition-all",
                        `bg-gradient-to-br ${getPresetColor(preset.category)}`
                      )}
                      whileHover={{ scale: 1.1, rotate: 10 }}
                    >
                      {getPresetIcon(preset.category)}
                    </motion.div>

                    {/* Content */}
                    <div className="space-y-2 pr-4">
                      <h3 className="text-lg font-bold text-white group-hover:text-blue-300 transition-colors line-clamp-2">
                        {preset.name}
                      </h3>
                      <p className="text-[#737373] text-sm leading-relaxed group-hover:text-[#A3A3A3] transition-colors line-clamp-2">
                        {preset.description || "A helpful workflow template"}
                      </p>
                      <p className="text-[10px] text-[#404040] mt-3 font-semibold uppercase tracking-widest">
                        {preset.category || 'Template'}
                      </p>
                    </div>

                    {/* Loading Indicator */}
                    {selectedPreset === preset.id && (
                      <motion.div 
                        className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl backdrop-blur-sm"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                      >
                        <motion.div 
                          className="flex flex-col items-center gap-2"
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ duration: 1, repeat: Infinity }}
                        >
                          <Loader2 size={24} className="text-blue-400 animate-spin" />
                          <span className="text-xs text-white font-semibold">Loading...</span>
                        </motion.div>
                      </motion.div>
                    )}
                  </motion.button>
                ))}
              </motion.div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
