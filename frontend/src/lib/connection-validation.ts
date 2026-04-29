/**
 * Connection Validation Rules
 * Defines which node types can connect to each other
 */

export type DataType = "text" | "image" | "video" | "any";

export interface HandleMetadata {
  dataType: DataType;
  nodeType: string;
  handleId: string;
}

/**
 * Define which data types each node produces (outputs)
 */
export const nodeOutputTypes: Record<string, DataType> = {
  textInput: "text",
  uploadImage: "image",
  uploadVideo: "video",
  runLLM: "text",
  cropImage: "image",
  extractFrame: "image",
};

/**
 * Define which data types each node accepts (inputs)
 * Maps nodeType to a record of handleId -> acceptable data types
 */
export const nodeInputTypes: Record<string, Record<string, DataType[]>> = {
  textInput: {
    // textInput has no inputs
  },
  uploadImage: {
    // uploadImage has no inputs
  },
  uploadVideo: {
    // uploadVideo has no inputs
  },
  runLLM: {
    system_prompt: ["text"],
    user_message: ["text"],
    images: ["image"],
  },
  cropImage: {
    image_uri: ["image"],
    x_percent: ["text", "any"],
    y_percent: ["text", "any"],
    width_percent: ["text", "any"],
    height_percent: ["text", "any"],
  },
  extractFrame: {
    video_uri: ["video"],
    timestamp: ["text", "any"],
  },
};

/**
 * Check if a connection is valid
 * @param sourceNode - Source node type
 * @param sourceHandle - Source handle ID
 * @param targetNode - Target node type
 * @param targetHandle - Target handle ID
 * @returns true if connection is valid, false otherwise
 */
export function isValidConnection(
  sourceNode: string,
  sourceHandle: string,
  targetNode: string,
  targetHandle: string
): boolean {
  // Get the output type of the source node
  const sourceOutputType = nodeOutputTypes[sourceNode];
  if (!sourceOutputType) {
    // Unknown source node type - allow connection
    return true;
  }

  // Get the accepted input types for the target handle
  const targetInputs = nodeInputTypes[targetNode];
  if (!targetInputs) {
    // Unknown target node - allow connection
    return true;
  }

  const acceptedTypes = targetInputs[targetHandle];
  if (!acceptedTypes) {
    // This target handle doesn't accept inputs (probably an output handle)
    return false;
  }

  // Check if source output type is compatible with target input
  return acceptedTypes.includes(sourceOutputType) || acceptedTypes.includes("any");
}

/**
 * Get connection color based on data type
 */
export function getHandleColor(dataType: DataType): string {
  switch (dataType) {
    case "text":
      return "#FACC15"; // amber
    case "image":
      return "#EC4899"; // pink
    case "video":
      return "#8B5CF6"; // purple
    case "any":
      return "#6B7280"; // gray
    default:
      return "#6B7280";
  }
}

/**
 * Prevent circular connections
 */
export function wouldCreateCycle(
  edges: any[],
  sourceNodeId: string,
  targetNodeId: string
): boolean {
  // Simple cycle detection: check if there's already a path from target to source
  const visited = new Set<string>();
  const queue = [targetNodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === sourceNodeId) {
      return true; // Would create a cycle
    }

    if (visited.has(current)) {
      continue;
    }
    visited.add(current);

    // Find all nodes this node connects to
    edges.forEach((edge) => {
      if (edge.source === current && !visited.has(edge.target)) {
        queue.push(edge.target);
      }
    });
  }

  return false;
}
