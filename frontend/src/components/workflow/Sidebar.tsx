import React, { useState, useRef, useEffect } from "react";
import { 
  Search, 
  Menu, 
  Type, 
  Image as ImageIcon, 
  Video, 
  Cpu, 
  Crop, 
  Scissors,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  MoreVertical,
  LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

const NODE_TYPES = [
  { type: 'textInput', label: 'Text Node', icon: <Type size={16} />, color: 'from-blue-500 to-cyan-500' },
  { type: 'uploadImage', label: 'Upload Image', icon: <ImageIcon size={16} />, color: 'from-green-500 to-emerald-500' },
  { type: 'uploadVideo', label: 'Upload Video', icon: <Video size={16} />, color: 'from-purple-500 to-pink-500' },
  { type: 'runLLM', label: 'Run LLM', icon: <Cpu size={16} />, color: 'from-orange-500 to-red-500' },
  { type: 'cropImage', label: 'Crop Image', icon: <Crop size={16} />, color: 'from-indigo-500 to-blue-500' },
  { type: 'extractFrame', label: 'Extract Frame', icon: <Scissors size={16} />, color: 'from-rose-500 to-pink-500' },
];

export const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const { signOut } = useClerk();
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/');
  };

  const filteredNodes = NODE_TYPES.filter(n => n.label.toLowerCase().includes(search.toLowerCase()));

  return (
    <motion.div 
      className={cn(
        "h-full bg-gradient-to-b from-[#0B0B0B] to-[#000000] border-r border-[#2E2E2E] transition-all duration-300 flex flex-col relative",
        collapsed ? "w-12" : "w-72"
      )}
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      {/* Collapse Button */}
      <motion.button 
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 bg-gradient-to-br from-[#1B1B1B] to-[#0F0F0F] border border-[#2E2E2E] rounded-full p-1 text-[#737373] hover:text-white z-50 transition-all hover:border-[#3E3E3E] hover:shadow-lg"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </motion.button>

      {/* Header */}
      <motion.div 
        className="p-4 flex items-center gap-3 border-b border-[#2E2E2E]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg flex items-center justify-center shrink-0 shadow-lg">
          <Sparkles size={18} className="text-white" />
        </div>
        <motion.div
          animate={{ width: collapsed ? 0 : "auto" }}
          style={{ overflow: "hidden" }}
        >
          <span className="font-black text-lg tracking-tight bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            NextFlow
          </span>
        </motion.div>
      </motion.div>

      {/* Search */}
      {!collapsed && (
        <motion.div 
          className="px-4 py-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="relative group">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373] group-focus-within:text-blue-400 transition-colors" />
            <input 
              type="text" 
              placeholder="Search nodes..." 
              className="w-full bg-[#1B1B1B] border border-[#2E2E2E] rounded-lg py-2.5 pl-9 pr-4 text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </motion.div>
      )}

      {/* Nodes List */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-2">
        {!collapsed && filteredNodes.length > 0 && (
          <motion.div 
            className="px-2 mb-4 flex items-center justify-between"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <span className="text-[10px] text-[#737373] uppercase font-black tracking-widest">Nodes ({filteredNodes.length})</span>
          </motion.div>
        )}
        
        <div className="space-y-2">
          {filteredNodes.map((node, index) => (
            <motion.div
              key={node.type}
              draggable
              onDragStart={(e) => {
                if (e instanceof DragEvent || (e as any).dataTransfer) {
                  onDragStart(e as unknown as React.DragEvent, node.type);
                }
              }}
              onClick={() => {
                const event = new CustomEvent('add-node', { detail: { type: node.type } });
                window.dispatchEvent(event);
              }}
              className={cn(
                "group flex items-center gap-3 p-2.5 rounded-lg cursor-grab active:cursor-grabbing hover:bg-white/5 border border-transparent hover:border-[#2E2E2E] transition-all",
                collapsed ? "justify-center px-2" : "px-3"
              )}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: collapsed ? 0 : index * 0.05 }}
              whileHover={{ x: collapsed ? 0 : 4 }}
              whileTap={{ scale: 0.95 }}
            >
              {/* Icon with gradient background */}
              <motion.div 
                className={cn(
                  "p-2 rounded-lg bg-gradient-to-br shadow-lg text-white shrink-0 group-hover:shadow-xl transition-all",
                  `${node.color}`
                )}
                whileHover={{ scale: 1.1 }}
              >
                {node.icon}
              </motion.div>

              {/* Label and Add Button */}
              {!collapsed && (
                <motion.div 
                  className="flex-1 min-w-0"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 + 0.1 }}
                >
                  <span className="text-xs font-semibold text-[#F6F6F6] group-hover:text-white transition-colors block truncate">
                    {node.label}
                  </span>
                  <span className="text-[10px] text-[#737373] group-hover:text-[#A3A3A3] transition-colors">
                    Drag or click
                  </span>
                </motion.div>
              )}

              {/* Plus Icon */}
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileHover={{ opacity: 1, scale: 1 }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                >
                  <div className="p-1 bg-white/10 rounded-lg">
                    <Plus size={14} className="text-white" />
                  </div>
                </motion.div>
              )}
            </motion.div>
          ))}

          {/* No Results */}
          {!collapsed && filteredNodes.length === 0 && search && (
            <motion.div 
              className="text-center py-8 text-[#737373]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              <p className="text-xs">No nodes match your search</p>
            </motion.div>
          )}
        </div>
      </div>
      
      {/* Footer with Profile */}
      <motion.div 
        className="p-4 border-t border-[#2E2E2E] bg-gradient-to-t from-[#0F0F0F] to-transparent relative"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
          <motion.div 
            className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 shrink-0 flex items-center justify-center text-white font-bold text-xs shadow-lg"
            whileHover={{ scale: 1.1 }}
          >
            RR
          </motion.div>
          {!collapsed && (
            <>
              <motion.div 
                className="flex flex-col min-w-0 flex-1"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.6 }}
              >
                <span className="text-xs font-bold text-white truncate">You</span>
                <span className="text-[10px] text-[#737373]">Ready to build</span>
              </motion.div>
              
              {/* 3 Dots Menu */}
              <div className="relative" ref={menuRef}>
                <motion.button
                  onClick={() => setShowMenu(!showMenu)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-[#737373] hover:text-white transition-colors cursor-pointer"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <MoreVertical size={16} />
                </motion.button>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {showMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute bottom-full right-0 mb-2 w-40 bg-[#1B1B1B] border border-[#2E2E2E] rounded-lg shadow-xl overflow-hidden z-50"
                    >
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-[#F6F6F6] hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <LogOut size={14} />
                        <span>Logout</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
