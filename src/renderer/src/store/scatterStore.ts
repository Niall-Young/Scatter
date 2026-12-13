import { create } from "zustand";
import type {
  Attachment,
  ScatterDocument,
  ScatterEdge,
  ScatterNode,
  ScatterProjectInfo
} from "../../../shared/types";

const MAX_HISTORY_LENGTH = 100;

interface CanvasSnapshot {
  nodes: ScatterNode[];
  edges: ScatterEdge[];
}

interface CanvasHistory {
  past: CanvasSnapshot[];
  future: CanvasSnapshot[];
  transactionStart: CanvasSnapshot | null;
}

interface CanvasChange {
  nodes?: ScatterNode[];
  edges?: ScatterEdge[];
}

export interface NodeConnectivity {
  parents: ReadonlySet<string>;
  children: ReadonlySet<string>;
}

const EMPTY_CONNECTIVITY: NodeConnectivity = {
  parents: new Set(),
  children: new Set()
};

function computeNodeConnectivity(
  nodes: ScatterNode[],
  edges: ScatterEdge[],
  previousNodes?: ScatterNode[],
  previousEdges?: ScatterEdge[],
  previousConnectivity?: NodeConnectivity
): NodeConnectivity {
  if (edges.length === 0 || nodes.length === 0) {
    return EMPTY_CONNECTIVITY;
  }

  if (
    previousConnectivity &&
    previousEdges === edges &&
    previousNodes &&
    previousNodes.length === nodes.length &&
    previousNodes.every((node, index) => node.id === nodes[index]?.id)
  ) {
    return previousConnectivity;
  }

  const nodeIds = new Set<string>();
  for (let index = 0; index < nodes.length; index += 1) {
    nodeIds.add(nodes[index].id);
  }

  const parents = new Set<string>();
  const children = new Set<string>();
  for (let index = 0; index < edges.length; index += 1) {
    const edge = edges[index];
    if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
      parents.add(edge.target);
      children.add(edge.source);
    }
  }

  return { parents, children };
}

interface ScatterState {
  project: ScatterProjectInfo | null;
  nodes: ScatterNode[];
  edges: ScatterEdge[];
  nodeConnectivity: NodeConnectivity;
  selectedNodeId: string | null;
  drawer: "markdown" | null;
  theme: "light" | "dark";
  canUndo: boolean;
  canRedo: boolean;
  history: CanvasHistory;
  setProjectDocument: (project: ScatterProjectInfo, document: ScatterDocument) => void;
  clearProject: () => void;
  replaceCanvasLive: (change: CanvasChange) => void;
  commitCanvasChange: (change: CanvasChange) => void;
  beginHistoryTransaction: () => void;
  commitHistoryTransaction: () => void;
  cancelHistoryTransaction: () => void;
  undo: () => void;
  redo: () => void;
  updateNodeData: (nodeId: string, patch: Partial<ScatterNode["data"]>) => void;
  appendAttachments: (nodeId: string, attachments: Attachment[]) => void;
  removeAttachment: (nodeId: string, attachmentId: string) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  setDrawer: (drawer: "markdown" | null) => void;
  setTheme: (theme: "light" | "dark") => void;
}

function cloneEdgeForHistory(edge: ScatterEdge): ScatterEdge {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    label: edge.label
  };
}

function cloneNodeForHistory(node: ScatterNode): ScatterNode {
  const { selected: _selected, data, ...nodeRest } = node;

  return {
    ...nodeRest,
    type: "task",
    position: { ...node.position },
    data: {
      ...data,
      attachments: data.attachments.map((attachment) => ({ ...attachment }))
    }
  } as ScatterNode;
}

function createSnapshot(nodes: ScatterNode[], edges: ScatterEdge[]): CanvasSnapshot {
  return {
    nodes: nodes.map(cloneNodeForHistory),
    edges: edges.map(cloneEdgeForHistory)
  };
}

function attachmentsEqual(left: Attachment[], right: Attachment[]): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === b) continue;
    if (
      a.id !== b.id ||
      a.kind !== b.kind ||
      a.source !== b.source ||
      a.originalName !== b.originalName ||
      a.storedPath !== b.storedPath ||
      a.relativePath !== b.relativePath ||
      a.fileUrl !== b.fileUrl ||
      a.mime !== b.mime ||
      a.size !== b.size ||
      a.createdAt !== b.createdAt
    ) {
      return false;
    }
  }
  return true;
}

function nodesDocumentEqual(left: ScatterNode[], right: ScatterNode[]): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === b) continue;
    if (
      a.id !== b.id ||
      a.position.x !== b.position.x ||
      a.position.y !== b.position.y ||
      a.width !== b.width ||
      a.height !== b.height ||
      a.data.title !== b.data.title ||
      a.data.body !== b.data.body ||
      !attachmentsEqual(a.data.attachments, b.data.attachments)
    ) {
      return false;
    }
  }
  return true;
}

function edgesDocumentEqual(left: ScatterEdge[], right: ScatterEdge[]): boolean {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (a === b) continue;
    if (a.id !== b.id || a.source !== b.source || a.target !== b.target || a.label !== b.label) {
      return false;
    }
  }
  return true;
}

function canvasDocumentEqual(
  leftNodes: ScatterNode[],
  leftEdges: ScatterEdge[],
  rightNodes: ScatterNode[],
  rightEdges: ScatterEdge[]
): boolean {
  return nodesDocumentEqual(leftNodes, rightNodes) && edgesDocumentEqual(leftEdges, rightEdges);
}

function pushHistory(past: CanvasSnapshot[], snapshot: CanvasSnapshot): CanvasSnapshot[] {
  return [...past, snapshot].slice(-MAX_HISTORY_LENGTH);
}

function historyFlags(history: CanvasHistory): Pick<ScatterState, "canUndo" | "canRedo"> {
  return {
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0
  };
}

export const useScatterStore = create<ScatterState>((set, get) => {
  const setHistory = (history: CanvasHistory): void => {
    set({
      history,
      ...historyFlags(history)
    });
  };

  const applySnapshot = (snapshot: CanvasSnapshot): void => {
    const state = get();
    const selectedNodeId = state.selectedNodeId && snapshot.nodes.some((node) => node.id === state.selectedNodeId) ? state.selectedNodeId : null;
    const nextNodes = snapshot.nodes.map((node) => ({ ...cloneNodeForHistory(node), selected: selectedNodeId === node.id }));
    const nextEdges = snapshot.edges.map(cloneEdgeForHistory);

    set({
      nodes: nextNodes,
      edges: nextEdges,
      nodeConnectivity: computeNodeConnectivity(nextNodes, nextEdges),
      selectedNodeId
    });
  };

  const closePendingTransaction = (): void => {
    const state = get();
    const transactionStart = state.history.transactionStart;
    if (!transactionStart) return;

    const history = canvasDocumentEqual(transactionStart.nodes, transactionStart.edges, state.nodes, state.edges)
      ? {
          ...state.history,
          transactionStart: null
        }
      : {
          past: pushHistory(state.history.past, transactionStart),
          future: [],
          transactionStart: null
        };

    setHistory(history);
  };

  return {
    project: null,
    nodes: [],
    edges: [],
    nodeConnectivity: EMPTY_CONNECTIVITY,
    selectedNodeId: null,
    drawer: null,
    theme: "light",
    canUndo: false,
    canRedo: false,
    history: {
      past: [],
      future: [],
      transactionStart: null
    },
    setProjectDocument: (project, document) => {
      const nextNodes = document.nodes.map((node) => ({ ...node, selected: false }));
      const nextEdges = document.edges;
      set({
        project,
        nodes: nextNodes,
        edges: nextEdges,
        nodeConnectivity: computeNodeConnectivity(nextNodes, nextEdges),
        selectedNodeId: null,
        canUndo: false,
        canRedo: false,
        history: {
          past: [],
          future: [],
          transactionStart: null
        }
      });
    },
    clearProject: () =>
      set({
        project: null,
        nodes: [],
        edges: [],
        nodeConnectivity: EMPTY_CONNECTIVITY,
        selectedNodeId: null,
        drawer: null,
        canUndo: false,
        canRedo: false,
        history: {
          past: [],
          future: [],
          transactionStart: null
        }
      }),
    replaceCanvasLive: (change) => {
      const state = get();
      const nextNodes = change.nodes ?? state.nodes;
      const nextEdges = change.edges ?? state.edges;
      set({
        nodes: nextNodes,
        edges: nextEdges,
        nodeConnectivity: computeNodeConnectivity(nextNodes, nextEdges, state.nodes, state.edges, state.nodeConnectivity)
      });
    },
    commitCanvasChange: (change) => {
      const state = get();
      const nextNodes = change.nodes ?? state.nodes;
      const nextEdges = change.edges ?? state.edges;
      const nodeConnectivity = computeNodeConnectivity(nextNodes, nextEdges, state.nodes, state.edges, state.nodeConnectivity);

      if (state.history.transactionStart) {
        set({
          nodes: nextNodes,
          edges: nextEdges,
          nodeConnectivity
        });
        return;
      }

      if (canvasDocumentEqual(state.nodes, state.edges, nextNodes, nextEdges)) {
        set({
          nodes: nextNodes,
          edges: nextEdges,
          nodeConnectivity
        });
        return;
      }

      const currentSnapshot = createSnapshot(state.nodes, state.edges);
      const history = {
        past: pushHistory(state.history.past, currentSnapshot),
        future: [],
        transactionStart: null
      };

      set({
        nodes: nextNodes,
        edges: nextEdges,
        nodeConnectivity,
        history,
        ...historyFlags(history)
      });
    },
    beginHistoryTransaction: () => {
      const state = get();
      if (state.history.transactionStart) return;
      setHistory({
        ...state.history,
        transactionStart: createSnapshot(state.nodes, state.edges)
      });
    },
    commitHistoryTransaction: closePendingTransaction,
    cancelHistoryTransaction: () => {
      const state = get();
      const transactionStart = state.history.transactionStart;
      if (!transactionStart) return;
      applySnapshot(transactionStart);
      setHistory({
        ...state.history,
        transactionStart: null
      });
    },
    undo: () => {
      closePendingTransaction();

      const state = get();
      const previousSnapshot = state.history.past[state.history.past.length - 1];
      if (!previousSnapshot) return;

      const currentSnapshot = createSnapshot(state.nodes, state.edges);
      const history = {
        past: state.history.past.slice(0, -1),
        future: [currentSnapshot, ...state.history.future].slice(0, MAX_HISTORY_LENGTH),
        transactionStart: null
      };

      applySnapshot(previousSnapshot);
      setHistory(history);
    },
    redo: () => {
      closePendingTransaction();

      const state = get();
      const nextSnapshot = state.history.future[0];
      if (!nextSnapshot) return;

      const currentSnapshot = createSnapshot(state.nodes, state.edges);
      const history = {
        past: pushHistory(state.history.past, currentSnapshot),
        future: state.history.future.slice(1),
        transactionStart: null
      };

      applySnapshot(nextSnapshot);
      setHistory(history);
    },
    updateNodeData: (nodeId, patch) => {
      const state = get();
      state.commitCanvasChange({
        nodes: state.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                data: {
                  ...node.data,
                  ...patch
                }
              }
            : node
        )
      });
    },
    appendAttachments: (nodeId, attachments) => {
      const state = get();
      state.commitCanvasChange({
        nodes: state.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                data: {
                  ...node.data,
                  attachments: [...node.data.attachments, ...attachments]
                }
              }
            : node
        )
      });
    },
    removeAttachment: (nodeId, attachmentId) => {
      const state = get();
      state.commitCanvasChange({
        nodes: state.nodes.map((node) =>
          node.id === nodeId
            ? {
                ...node,
                data: {
                  ...node.data,
                  attachments: node.data.attachments.filter((attachment) => attachment.id !== attachmentId)
                }
              }
            : node
        )
      });
    },
    setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
    setDrawer: (drawer) => set({ drawer }),
    setTheme: (theme) => set({ theme })
  };
});
