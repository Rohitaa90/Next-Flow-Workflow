"use client";

import React, { useCallback, useRef, useState, useMemo, useEffect, memo } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  ReactFlowProvider,
  Panel,
  BackgroundVariant,
  OnConnect,
  SelectionMode,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { TextNode } from './nodes/TextNode';
import { UploadImageNode } from './nodes/UploadImageNode';
import { UploadVideoNode } from './nodes/UploadVideoNode';
import { RunLLMNode } from './nodes/RunLLMNode';
import { CropImageNode } from './nodes/CropImageNode';
import { ExtractFrameNode } from './nodes/ExtractFrameNode';
import { FloatingToolbar } from './FloatingToolbar';
import { PresetsModal } from './PresetsModal';
import { ShortcutsModal } from './ShortcutsModal';
import { SaveWorkflowModal } from './SaveWorkflowModal';
import { LoadWorkflowModal } from './LoadWorkflowModal';
import { NodeContextMenu } from './NodeContextMenu';
import { HistoryPanel } from './HistoryPanel';
import { Scissors, Undo2, Redo2, Save, Play, History } from 'lucide-react';
import { useAuth } from '@clerk/nextjs';
import { useWorkflowManager } from '@/hooks/useWorkflowManager';
import { useWorkflowExecution } from '@/hooks/useWorkflowExecution';
import { useToast } from '@/context/ToastContext';
import { workflowsApi } from '@/lib/api';
import { cn } from '@/lib/utils';
import { isValidConnection, wouldCreateCycle } from '@/lib/connection-validation';

const initialNodes: any[] = [
  {
    id: '1',
    type: 'uploadImage',
    position: { x: 100, y: 100 },
    data: { label: 'Upload Image' },
  },
  {
    id: '2',
    type: 'runLLM',
    position: { x: 450, y: 50 },
    data: { label: 'Run LLM' },
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
];

// Default empty node status for reference
const defaultNodeStatus: Record<string, 'idle' | 'running' | 'success' | 'error'> = {};

export const FlowCanvas = () => {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { getToken } = useAuth();
  const toast = useToast();
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [workflowId, setWorkflowId] = useState<string | null>(null);
  const [isMouseOverCanvas, setIsMouseOverCanvas] = useState(false);
  const [activeTool, setActiveTool] = useState("select");
  const [cutPoints, setCutPoints] = useState<{ x: number; y: number }[]>([]);
  const [visualPoints, setVisualPoints] = useState<{ x: number; y: number }[]>([]);
  const [isCutting, setIsCutting] = useState(false);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Workflow Manager
  const { saveWorkflow, loading: workflowLoading } = useWorkflowManager();
  
  // Workflow Execution
  const { executeWorkflow, loading: executionLoading, nodeStatus, result: executionResult, resetExecution } = useWorkflowExecution();

  // Update nodes with execution status in node.data - only if status actually changed
  useEffect(() => {
    setNodes((prevNodes) =>
      prevNodes.map((node) => {
        const newStatus = nodeStatus[node.id] || 'idle';
        const currentStatus = node.data?.executionStatus || 'idle';
        
        // Only create a new node object if status actually changed
        if (newStatus !== currentStatus) {
          return {
            ...node,
            data: {
              ...node.data,
              executionStatus: newStatus,
            },
          };
        }
        // Return the same node object reference if nothing changed
        return node;
      })
    );
  }, [nodeStatus, setNodes]);

  // Node types - defined once at module level to avoid React Flow warnings
  const handleRunSingleNode = useCallback(async (nodeId: string) => {
    if (!workflowId) {
      toast.error('Please save workflow first');
      return;
    }

    try {
      // Update node status to running
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId
            ? { ...n, data: { ...n.data, executionStatus: 'running' } }
            : n
        )
      );

      toast.info(`Running node ${nodeId}...`);

      // Call execute with scope: 'single'
      const response = await workflowsApi.execute(workflowId, 'single', getToken, [nodeId]);

      if (!response.success) {
        throw new Error(response.error || 'Failed to execute node');
      }

      // Get the node result
      const execResult = response.data as any;
      const nodeResult = execResult?.nodeResults?.[0];

      if (nodeResult) {
        // Update node with result
        setNodes((nds) =>
          nds.map((n) =>
            n.id === nodeId
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    executionStatus: nodeResult.status === 'success' ? 'success' : 'error',
                    output: nodeResult.output,
                    errorMessage: nodeResult.errorMessage,
                  },
                }
              : n
          )
        );

        if (nodeResult.status === 'success') {
          toast.success('Node executed successfully!');
        } else {
          toast.error(`Node failed: ${nodeResult.errorMessage}`);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Execution failed';
      toast.error(message);

      // Mark as error
      setNodes((nds) =>
        nds.map((n) =>
          n.id === nodeId
            ? { ...n, data: { ...n.data, executionStatus: 'error', errorMessage: message } }
            : n
        )
      );
    }
  }, [workflowId, setNodes, getToken, toast]);

  const nodeTypesWithStatus = useMemo(
    () => ({
      textInput: (props: any) => (
        <TextNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
      uploadImage: (props: any) => (
        <UploadImageNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
      uploadVideo: (props: any) => (
        <UploadVideoNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
      runLLM: (props: any) => (
        <RunLLMNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
      cropImage: (props: any) => (
        <CropImageNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
      extractFrame: (props: any) => (
        <ExtractFrameNode
          {...props}
          executionStatus={props.data.executionStatus}
          workflowId={workflowId}
          onRunNode={() => handleRunSingleNode(props.id)}
        />
      ),
    }),
    [workflowId]
  );

  // Undo/Redo History
  const [history, setHistory] = useState<{ nodes: any[]; edges: any[] }[]>([]);
  const [future, setFuture] = useState<{ nodes: any[]; edges: any[] }[]>([]);

  const takeSnapshot = useCallback(() => {
    setHistory((prev) => [...prev, { nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) }].slice(-50));
    setFuture([]);
  }, [nodes, edges]);

  const undo = useCallback(() => {
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    const newHistory = history.slice(0, history.length - 1);
    
    setFuture((prev) => [{ nodes, edges }, ...prev]);
    setNodes(previous.nodes);
    setEdges(previous.edges);
    setHistory(newHistory);
  }, [history, nodes, edges, setNodes, setEdges]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);
    
    setHistory((prev) => [...prev, { nodes, edges }]);
    setNodes(next.nodes);
    setEdges(next.edges);
    setFuture(newFuture);
  }, [future, nodes, edges, setNodes, setEdges]);

  const onConnect: OnConnect = useCallback(
    (params: Connection) => {
      // Validate connection type compatibility
      const sourceNode = nodes.find((n) => n.id === params.source);
      const targetNode = nodes.find((n) => n.id === params.target);

      if (!sourceNode || !targetNode) {
        console.warn('Source or target node not found');
        return;
      }

      // Check if connection would create a cycle
      if (wouldCreateCycle(edges, params.source, params.target)) {
        toast.error('Cannot create circular connections');
        return;
      }

      // Check data type compatibility
      const isValid = isValidConnection(
        sourceNode.type,
        params.sourceHandle || 'b', // default to source handle
        targetNode.type,
        params.targetHandle || 'a' // default to target handle
      );

      if (!isValid) {
        toast.error('Incompatible node types - cannot connect');
        return;
      }

      takeSnapshot();
      setEdges((eds) => addEdge(params, eds));
      toast.success('Connection created');
    },
    [nodes, edges, setEdges, takeSnapshot, toast],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow');

      if (typeof type === 'undefined' || !type) {
        return;
      }

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode = {
        id: (nodes.length + 1).toString(),
        type,
        position,
        data: { label: `${type} node` },
      };

      takeSnapshot();
      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, nodes, setNodes, takeSnapshot],
  );

  useEffect(() => {
    const handleAddNode = (event: any) => {
      if (!reactFlowInstance) return;

      const { type } = event.detail;
      
      // Get the center of the viewport
      const { x, y, zoom } = reactFlowInstance.getViewport();
      const position = reactFlowInstance.screenToFlowPosition({
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      });

      const newNode = {
        id: (Date.now()).toString(),
        type,
        position,
        data: { label: `${type} node` },
      };

      setNodes((nds) => nds.concat(newNode));
    };

    window.addEventListener('add-node', handleAddNode);
    window.addEventListener('open-presets', () => setShowPresets(true));
    window.addEventListener('tool-change', (e: any) => setActiveTool(e.detail.tool));

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.ctrlKey && e.key === 'z') {
        e.preventDefault();
        undo();
      }
      if (e.ctrlKey && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) {
        e.preventDefault();
        redo();
      }
      if (e.ctrlKey && e.key === 'a') {
        if (!isMouseOverCanvas) return;
        e.preventDefault();
        setNodes((nds) => nds.map((n) => ({ ...n, selected: true })));
        setEdges((eds) => eds.map((e) => ({ ...e, selected: true })));
      }
      if (e.ctrlKey && e.key === 'Enter') {
        e.preventDefault();
        setIsRunning(true);
        setTimeout(() => setIsRunning(false), 3000);
      }
      if (e.key === '?' || e.key === '/') {
        e.preventDefault();
        setShowShortcuts(true);
      }
      if (e.key === 'Escape') {
        setShowShortcuts(false);
        setShowPresets(false);
        setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
        setEdges((eds) => eds.map((e) => ({ ...e, selected: false })));
      }

      // Quick Node Creation
      const createNode = (type: string) => {
        if (!reactFlowInstance) return;
        const position = reactFlowInstance.screenToFlowPosition({
          x: window.innerWidth / 2,
          y: window.innerHeight / 2,
        });
        takeSnapshot();
        setNodes((nds) => nds.concat({
          id: Date.now().toString(),
          type,
          position,
          data: { label: `${type} node` },
        }));
      };

      if (e.key.toLowerCase() === 'n') createNode('textInput');
      if (e.key.toLowerCase() === 'i') createNode('uploadImage');
      if (e.key.toLowerCase() === 'v') createNode('uploadVideo');
      if (e.key.toLowerCase() === 'l') createNode('runLLM');
      if (e.key.toLowerCase() === 'e') createNode('cropImage'); // Representing enhance/edit
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('add-node', handleAddNode);
      window.removeEventListener('open-presets', () => setShowPresets(true));
      window.removeEventListener('tool-change', (e: any) => setActiveTool(e.detail.tool));
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [reactFlowInstance, setNodes, undo, redo]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (activeTool === 'cut') {
      setIsCutting(true);
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) return;
      
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const flowPos = reactFlowInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      setVisualPoints([{ x, y }]);
      setCutPoints([flowPos]);
    }
  }, [activeTool, reactFlowInstance]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    setMousePos({ x: e.clientX, y: e.clientY });
    if (isCutting && activeTool === 'cut') {
      const rect = reactFlowWrapper.current?.getBoundingClientRect();
      if (!rect) return;
      
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      const flowPos = reactFlowInstance.screenToFlowPosition({ x: e.clientX, y: e.clientY });
      setVisualPoints((prev) => [...prev, { x, y }]);
      setCutPoints((prev) => [...prev, flowPos]);
    }
  }, [isCutting, activeTool, reactFlowInstance]);

  const onPointerUp = useCallback(() => {
    if (isCutting) {
      if (cutPoints.length > 1) {
        takeSnapshot();
        setEdges((eds) => {
          return eds.filter((edge) => {
            const sourceNode = nodes.find((n) => n.id === edge.source);
            const targetNode = nodes.find((n) => n.id === edge.target);
            if (!sourceNode || !targetNode) return true;

            const midX = (sourceNode.position.x + targetNode.position.x) / 2;
            const midY = (sourceNode.position.y + targetNode.position.y) / 2;

            // Sample points along the edge (0%, 25%, 50%, 75%, 100%) for more accurate cutting
            const pointsToCheck = [
              { x: sourceNode.position.x + 100, y: sourceNode.position.y + 20 }, // Node connector approx offset
              { x: sourceNode.position.x * 0.75 + targetNode.position.x * 0.25, y: sourceNode.position.y * 0.75 + targetNode.position.y * 0.25 },
              { x: midX, y: midY },
              { x: sourceNode.position.x * 0.25 + targetNode.position.x * 0.75, y: sourceNode.position.y * 0.25 + targetNode.position.y * 0.75 },
              { x: targetNode.position.x, y: targetNode.position.y + 20 }
            ];

            const isCut = cutPoints.some(p => {
              return pointsToCheck.some(ep => {
                const dist = Math.sqrt(Math.pow(p.x - ep.x, 2) + Math.pow(p.y - ep.y, 2));
                return dist < 80; // Larger detection radius for better feel
              });
            });

            return !isCut;
          });
        });
      }
      
      setVisualPoints([]);
      setCutPoints([]);
      setIsCutting(false);
    }
  }, [isCutting, cutPoints, nodes, setEdges]);

  return (
    <div 
      className="flex-1 h-full relative" 
      ref={reactFlowWrapper}
      onMouseEnter={() => setIsMouseOverCanvas(true)}
      onMouseLeave={() => setIsMouseOverCanvas(false)}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={(connection) => {
          const sourceNode = nodes.find((n) => n.id === connection.source);
          const targetNode = nodes.find((n) => n.id === connection.target);
          
          if (!sourceNode || !targetNode) return false;
          
          // Check for cycles
          if (wouldCreateCycle(edges, connection.source, connection.target)) {
            return false;
          }
          
          // Check type compatibility
          return isValidConnection(
            sourceNode.type,
            connection.sourceHandle || 'b',
            targetNode.type,
            connection.targetHandle || 'a'
          );
        }}
        onInit={setReactFlowInstance}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onNodeDragStop={() => takeSnapshot()}
        onEdgeDoubleClick={(_, edge) => {
          takeSnapshot();
          setEdges((eds) => eds.filter((e) => e.id !== edge.id));
        }}
        onNodeContextMenu={(e, node) => {
          e.preventDefault();
          setMenu({ id: node.id, x: e.clientX, y: e.clientY });
        }}
        onPaneClick={() => setMenu(null)}
        nodeTypes={nodeTypesWithStatus}
        fitView
        snapToGrid
        snapGrid={[15, 15]}
        panOnDrag={activeTool === 'pan'}
        selectionOnDrag={activeTool !== 'cut' && activeTool !== 'pan'}
        selectionMode={SelectionMode.Partial}
        panOnScroll={true}
        zoomOnScroll={false}
        className={cn(activeTool === 'cut' && "cursor-none")}
      >
        <Background 
          variant={BackgroundVariant.Dots} 
          gap={20} 
          size={1} 
          color="#333" 
        />
        <Controls 
          position="bottom-right" 
          className="bg-[#1B1B1B] border border-[#2E2E2E] rounded-lg overflow-hidden shadow-2xl"
        />
        {/* <MiniMap 
          position="bottom-left"
          nodeColor="#262626"
          maskColor="rgba(0, 0, 0, 0.7)"
          className="!bg-[#1B1B1B] !border-[#2E2E2E] !rounded-xl overflow-hidden shadow-2xl"
        /> */}
        
        <Panel position="top-right" className="flex gap-2">
           <button
             onClick={() => {
               if (reactFlowInstance && nodes.length > 0) {
                 reactFlowInstance.fitView({ padding: 0.15, duration: 500 });
               } else if (nodes.length === 0) {
                 toast.info('Add nodes to fit view');
               }
             }}
             className="px-3 py-2 bg-[#262626] hover:bg-[#333333] text-[#F6F6F6] text-xs font-semibold rounded transition-all"
             title="Fit View"
           >
             ⛶
           </button>
           <button 
             onClick={async () => {
               try {
                 // Validation: Check if workflow has at least 1 node
                 if (nodes.length === 0) {
                   toast.error('Add at least 1 node to run workflow');
                   return;
                 }

                 // Auto-save if not saved yet
                 let id = workflowId;
                 if (!id) {
                   try {
                     const timestamp = new Date().toLocaleTimeString();
                     toast.info('Saving workflow...');
                     const savedWorkflow = await saveWorkflow(
                       `Workflow - ${timestamp}`,
                       'Auto-saved workflow',
                       nodes,
                       edges
                     );
                     if (savedWorkflow?.id) {
                       id = savedWorkflow.id;
                       setWorkflowId(id);
                       toast.success('Workflow saved!');
                     } else {
                       throw new Error('Failed to auto-save workflow');
                     }
                   } catch (saveErr) {
                     const message = saveErr instanceof Error ? saveErr.message : 'Failed to save workflow';
                     toast.error(message);
                     throw saveErr;
                   }
                 }
                 
                 if (!id) {
                   throw new Error('Workflow ID not available');
                 }
                 
                 toast.info('Executing workflow...');
                 await executeWorkflow(id, 'full');
                 toast.success('Workflow executed successfully!');
               } catch (err) {
                 const message = err instanceof Error ? err.message : 'Execution failed';
                 console.error('Execution failed:', err);
                 toast.error(message);
               }
             }}
             disabled={executionLoading || workflowLoading}
             className="px-4 py-2 bg-white text-black font-bold text-xs rounded-lg hover:bg-[#F6F6F6] cursor-pointer transition-all shadow-lg uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
           >
              <Play size={14} />
              {executionLoading ? 'Running...' : 'Run Workflow'}
           </button>
           {/* Run Selected Button - Only show when nodes are selected */}
           {nodes.filter(n => n.selected).length > 0 && (
             <button 
               onClick={async () => {
                 try {
                   const selectedNodes = nodes.filter(n => n.selected);
                   
                   if (selectedNodes.length === 0) {
                     toast.error('No nodes selected');
                     return;
                   }

                   let id = workflowId;
                   
                   // Always save current state before execution to capture latest node data
                   if (id) {
                     // Quick save without fetching - just update with current state
                     console.log('[FlowCanvas] Saving current node state before execution');
                     console.log('[FlowCanvas] Nodes to save:', nodes.map(n => ({ id: n.id, type: n.type, data: n.data })));
                     
                     const workflow = await workflowsApi.get(id, await getToken() || undefined);
                     if (workflow.success && workflow.data) {
                       const workflowData = workflow.data as any;
                       await saveWorkflow(
                         workflowData.name,
                         workflowData.description,
                         nodes, // Use current nodes with latest data
                         edges
                       );
                       console.log('[FlowCanvas] State saved successfully');
                     }
                   } else {
                     // No workflow ID - create new workflow
                     const timestamp = new Date().toLocaleTimeString();
                     toast.info('Saving workflow...');
                     const savedWorkflow = await saveWorkflow(
                       `Workflow - ${timestamp}`,
                       'Auto-saved workflow',
                       nodes,
                       edges
                     );
                     if (savedWorkflow?.id) {
                       id = savedWorkflow.id;
                       setWorkflowId(id);
                       toast.success('Workflow saved!');
                     } else {
                       throw new Error('Failed to auto-save workflow');
                     }
                   }
                   
                   if (!id) throw new Error('Workflow ID not available');

                   const selectedNodeIds = selectedNodes.map(n => n.id);
                   
                   // Mark nodes as running
                   setNodes((nds) =>
                     nds.map((n) =>
                       selectedNodeIds.includes(n.id)
                         ? { ...n, data: { ...n.data, executionStatus: 'running' } }
                         : n
                     )
                   );
                   
                   toast.info(`Executing ${selectedNodeIds.length} selected node(s)...`);
                   
                   const response = await workflowsApi.execute(id, 'partial', getToken, selectedNodeIds);

                   if (!response.success) {
                     throw new Error(response.error || 'Failed to execute selected nodes');
                   }

                   const execResult = response.data as any;
                   const runId = execResult.runId;

                   // Poll for results
                   toast.info('Waiting for results...');
                   let attempts = 0;
                   const maxAttempts = 30; // 30 seconds max
                   
                   const pollResults = async () => {
                     attempts++;
                     
                     if (attempts > maxAttempts) {
                       toast.error('Execution timeout - check history panel');
                       return;
                     }

                     try {
                       const pollToken = await getToken();
                       if (!pollToken) {
                         toast.error('Authentication expired');
                         return;
                       }
                       
                       const historyResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/workflows/${id}/history`, {
                         headers: { Authorization: `Bearer ${pollToken}` },
                       });
                       
                       if (!historyResponse.ok) throw new Error('Failed to fetch history');
                       
                       const historyData = await historyResponse.json();
                       const latestRun = historyData.data?.runs?.[0];
                       
                       if (latestRun && latestRun.id === runId) {
                         if (latestRun.status === 'running') {
                           // Still running, poll again
                           setTimeout(pollResults, 1000);
                           return;
                         }
                         
                         // Execution completed
                         if (latestRun.status === 'completed' || latestRun.status === 'failed' || latestRun.status === 'success') {
                           // Update nodes with results
                           const nodeResults = latestRun.nodeResults || [];
                           
                           console.log('[FlowCanvas] Updating nodes with results:', nodeResults);
                           
                           setNodes((nds) =>
                             nds.map((n) => {
                               const result = nodeResults.find((r: any) => r.nodeId === n.id);
                               if (result) {
                                 console.log(`[FlowCanvas] Updating node ${n.id} with output:`, result.output);
                                 return {
                                   ...n,
                                   data: {
                                     ...n.data,
                                     executionStatus: result.status === 'success' ? 'success' : 'error',
                                     output: result.output,
                                     errorMessage: result.errorMessage,
                                   },
                                 };
                               }
                               return n;
                             })
                           );
                           
                           if (latestRun.status === 'completed') {
                             toast.success('Selected nodes executed successfully!');
                           } else {
                             toast.error('Execution failed - check nodes for errors');
                           }
                         }
                       } else {
                         // Run not found yet, poll again
                         setTimeout(pollResults, 1000);
                       }
                     } catch (err) {
                       console.error('Polling error:', err);
                       setTimeout(pollResults, 1000);
                     }
                   };
                   
                   // Start polling after 2 seconds
                   setTimeout(pollResults, 2000);
                   
                 } catch (err) {
                   const message = err instanceof Error ? err.message : 'Execution failed';
                   console.error('Execution failed:', err);
                   toast.error(message);
                 }
               }}
               disabled={executionLoading || workflowLoading}
               className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold text-xs rounded-lg hover:from-purple-500 hover:to-pink-500 cursor-pointer transition-all shadow-lg uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
             >
               <Play size={14} />
               Run Selected ({nodes.filter(n => n.selected).length})
             </button>
           )}
           <button 
             onClick={() => setShowHistory(true)}
             className="px-4 py-2 bg-[#1B1B1B] border border-[#2E2E2E] text-[#F6F6F6] font-bold text-xs rounded-lg hover:bg-[#262626] cursor-pointer transition-all shadow-lg uppercase tracking-wider flex items-center gap-2"
           >
              <History size={14} />
              History
           </button>
           <button 
             onClick={() => setShowSaveModal(true)}
             disabled={workflowLoading}
             className="px-4 py-2 bg-[#1B1B1B] border border-[#2E2E2E] text-[#F6F6F6] font-bold text-xs rounded-lg hover:bg-[#262626] cursor-pointer transition-all shadow-lg uppercase tracking-wider disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
           >
              <Save size={14} />
              Save
           </button>
           <button 
             onClick={() => setShowLoadModal(true)}
             className="px-4 py-2 bg-[#1B1B1B] border border-[#2E2E2E] text-[#F6F6F6] font-bold text-xs rounded-lg hover:bg-[#262626] cursor-pointer transition-all shadow-lg uppercase tracking-wider flex items-center gap-2"
           >
              Load
           </button>
        </Panel>
        
        <FloatingToolbar />

        {/* Undo / Redo Controls */}
        <Panel position="bottom-left" className="mb-4 ml-4 flex gap-2">
          <div className="flex bg-[#1B1B1B]/80 backdrop-blur-xl border border-[#2E2E2E] rounded-xl p-1 shadow-2xl">
            <button 
              onClick={undo}
              disabled={history.length === 0}
              className="p-2.5 text-[#737373] hover:text-[#F6F6F6] hover:bg-white/5 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <Undo2 size={18} />
            </button>
            <div className="w-[1px] bg-[#2E2E2E] my-1.5" />
            <button 
              onClick={redo}
              disabled={future.length === 0}
              className="p-2.5 text-[#737373] hover:text-[#F6F6F6] hover:bg-white/5 rounded-lg transition-all disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
            >
              <Redo2 size={18} />
            </button>
          </div>
        </Panel>

        {isCutting && visualPoints.length > 1 && (
          <svg className="absolute inset-0 pointer-events-none z-[150] w-full h-full">
            <path
              d={`M ${visualPoints.map(p => `${p.x} ${p.y}`).join(' L ')}`}
              fill="none"
              stroke="#ef4444"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeLinecap="round"
            />
          </svg>
        )}

        {activeTool === 'cut' && (
          <div 
            className="fixed pointer-events-none z-[200] transition-transform duration-75 ease-out"
            style={{ 
              left: mousePos.x, 
              top: mousePos.y,
              transform: `translate(-50%, -50%) rotate(${isCutting ? '-20deg' : '0deg'})`
            }}
          >
            <Scissors size={24} className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
          </div>
        )}

        {menu && (
          <NodeContextMenu
            x={menu.x}
            y={menu.y}
            onClose={() => setMenu(null)}
            onDelete={() => {
              takeSnapshot();
              setNodes((nds) => nds.filter((n) => n.id !== menu.id));
            }}
            onDuplicate={() => {
              const node = nodes.find((n) => n.id === menu.id);
              if (node) {
                takeSnapshot();
                const newNode = {
                  ...node,
                  id: Date.now().toString(),
                  position: { x: node.position.x + 30, y: node.position.y + 30 },
                };
                setNodes((nds) => nds.concat(newNode));
              }
            }}
          />
        )}

        {isRunning && (
          <Panel position="top-center" className="mt-4 w-[400px]">
            <div className="bg-[#1B1B1B] border border-[#2E2E2E] rounded-xl p-3 shadow-2xl backdrop-blur-xl flex flex-col gap-2">
              <div className="flex justify-between items-center text-[10px] font-bold text-[#A3A3A3] uppercase tracking-wider">
                <span>Executing Workflow...</span>
                <span>65%</span>
              </div>
              <div className="w-full h-1 bg-[#262626] rounded-full overflow-hidden">
                <div className="h-full bg-white w-[65%] shadow-[0_0_10px_rgba(255,255,255,0.5)] transition-all duration-1000" />
              </div>
            </div>
          </Panel>
        )}

        <AnimatePresence>
          {showPresets && (
            <PresetsModal 
              onClose={() => setShowPresets(false)}
              onSelectPreset={(preset) => {
                if (preset.workflowTemplate) {
                  setNodes(preset.workflowTemplate.nodes);
                  setEdges(preset.workflowTemplate.edges);
                  toast.success(`✨ Preset Loaded: "${preset.title}" workflow loaded`);
                }
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
        </AnimatePresence>
      </ReactFlow>

      <SaveWorkflowModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        onSave={async (name, description) => {
          const result = await saveWorkflow(name, description, nodes, edges);
          if (result?.id) {
            setWorkflowId(result.id);
          }
        }}
        isLoading={workflowLoading}
      />
      
      <LoadWorkflowModal 
        isOpen={showLoadModal}
        onClose={() => setShowLoadModal(false)}
        onLoad={async (workflow) => {
          try {
            const token = await getToken();
            if (!token) return;
            const response = await workflowsApi.get(workflow.id, token);
            if (response.success && response.data) {
              const data = response.data as any;
              setNodes(data.nodes || []);
              setEdges(data.edges || []);
              setWorkflowId(workflow.id);
              resetExecution();
            }
          } catch (err) {
            console.error('Failed to load workflow:', err);
          }
        }}
      />
      
      <HistoryPanel 
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        workflowId={workflowId || ''}
      />
    </div>
  );
};

export const FlowCanvasWithProvider = () => (
  <ReactFlowProvider>
    <FlowCanvas />
  </ReactFlowProvider>
);
