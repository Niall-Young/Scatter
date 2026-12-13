export type AttachmentKind = "image" | "file";
export type AttachmentSource = "upload" | "drop" | "paste" | "clipboard";
export type LanguagePreference = "zh" | "en";
export type ThemePreference = "system" | "light" | "dark";
export type MarkdownCopyMode = "path" | "file";

export interface MarkdownCopyRequest {
  projectPath: string;
  nodeId: string;
  markdown: string;
  mode: MarkdownCopyMode;
}

export type AppUpdateStatus = "idle" | "checking" | "available" | "downloading" | "downloaded" | "installing" | "not-available" | "error";
export type AppUpdateErrorCode = "development-mode" | "check-failed" | "install-failed";
export const achievementIds = [
  "oneshot",
  "gunslinger",
  "three-musketeers",
  // Retain previously unlocked dates when saving older achievement files.
  "codex-rookie",
  "double-take",
  "idea-overlord",
  "master-builder",
  "gone-in-a-flash"
] as const;
export type AchievementId = (typeof achievementIds)[number];

export interface AppSettings {
  themePreference: ThemePreference;
  language: LanguagePreference;
}

export const defaultAppSettings = {
  themePreference: "system",
  language: "zh"
} satisfies AppSettings;

export interface AchievementState {
  unlockedAt: Partial<Record<AchievementId, string>>;
  projectPaths: string[];
  usageDates: string[];
}

export const defaultAchievementState = {
  unlockedAt: {},
  projectPaths: [],
  usageDates: []
} satisfies AchievementState;

export interface ScatterProjectInfo {
  missing?: boolean;
  name: string;
  path: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  kind: AttachmentKind;
  source: AttachmentSource;
  originalName: string;
  storedPath: string;
  relativePath: string;
  fileUrl: string;
  mime: string;
  size: number;
  createdAt: string;
}

export interface AttachmentInput {
  name: string;
  mime?: string;
  source: AttachmentSource;
  path?: string;
  bookmark?: string;
  bytes?: ArrayBuffer;
}

export interface ScatterNodeData extends Record<string, unknown> {
  title: string;
  body: string;
  attachments: Attachment[];
}

export interface ScatterNode {
  id: string;
  type: "task";
  position: { x: number; y: number };
  width?: number;
  height?: number;
  selected?: boolean;
  data: ScatterNodeData;
}

export interface ScatterEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface ScatterDocument {
  version: 1;
  projectName: string;
  updatedAt: string;
  viewport: { x: number; y: number; zoom: number };
  nodes: ScatterNode[];
  edges: ScatterEdge[];
}

export interface OpenProjectResult {
  project: ScatterProjectInfo;
  document: ScatterDocument;
}

export interface AppUpdateState {
  status: AppUpdateStatus;
  currentVersion: string;
  availableVersion?: string;
  downloadedVersion?: string;
  progressPercent?: number;
  errorCode?: AppUpdateErrorCode;
  errorMessage?: string;
  isPackaged: boolean;
  canCheck: boolean;
  canInstall: boolean;
}
