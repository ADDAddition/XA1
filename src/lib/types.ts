export type Locale =
  | "en"
  | "fr"
  | "es"
  | "pt"
  | "de"
  | "it"
  | "ar"
  | "zh"
  | "ja"
  | "ko"
  | "ru"
  | "nl"
  | "tr"
  | "hi";

export type ModelMode = "auto" | "reasoning" | "code" | "fast" | "direct";

export type ToolLogEntry = {
  tool: string;
  input: string;
  status: "ok" | "error";
  ms: number;
  summary?: string;
};

export type GeneratedFile = {
  name: string;
  mime: string;
  content: string;
  isSvg?: boolean;
};

export type WorkspaceTab = "chat" | "team" | "phone";

export type JobStatus = "queued" | "working" | "needs_you" | "done" | "rejected";

export type MessageRole = "user" | "bot" | "system";

export type AgentToolKind =
  | "open_app"
  | "run_shortcut"
  | "edit_table"
  | "write_file"
  | "search"
  | "create_desk"
  | "draft";

export type AgentTool = {
  kind: AgentToolKind;
  label: string;
  url?: string;
  sheetId?: string;
  auto?: boolean;
};

export type MediaKind = "image" | "video";

export type MessageMedia = {
  kind: MediaKind;
  url: string;
};

export type IosActionStep = {
  action: string;
  params: Record<string, string | number | boolean>;
};

export type WebSource = {
  title: string;
  url: string;
  snippet?: string;
};

export type Macro = {
  id: string;
  name: string;
  nameEn?: string;
  icon: string;
  builtin?: boolean;
  steps: IosActionStep[];
};

export type Message = {
  id: string;
  role: MessageRole;
  text: string;
  at: number;
  openUrl?: string;
  openLabel?: string;
  model?: string;
  tools?: AgentTool[];
  media?: MessageMedia;
  actions?: IosActionStep[];
  sources?: WebSource[];
  /** User message came from a voice message (speech-to-text). */
  voice?: boolean;
  /** Fluid mode auto-launched these actions on iOS. */
  launched?: boolean;
  /** Steps were sent to the background queue (/api/queue). */
  bgQueued?: boolean;
  reasoning?: string;
  toolLog?: ToolLogEntry[];
  files?: GeneratedFile[];
  pending?: boolean;
  sheetId?: string;
  queued?: AgentTool[];
};

export type BotId =
  | "chef"
  | "iphone"
  | "comms"
  | "research"
  | "writer"
  | "planner"
  | "money"
  | "sales";

export type Bot = {
  id: BotId;
  name: string;
  nameFr: string;
  job: string;
  jobFr: string;
  accent: string;
  last: string;
  lastAt: number;
  log: Message[];
};

export type Job = {
  id: string;
  bot: string;
  botId: BotId;
  task: string;
  ask?: string;
  status: JobStatus;
  result?: string;
  at: number;
};

export type MemoryNote = {
  id: string;
  text: string;
  at: number;
};

export type DeskFile = {
  name: string;
  body: string;
  at: number;
};

export type DeskKind = "mesh" | "rdp" | "tunnel";

export type DeskSession = {
  id: string;
  code: string;
  kind: DeskKind;
  address: string;
  port: number;
  username: string;
  rdp: string;
  tunnelCommand: string;
  createdBy: "user" | "agent";
  createdAt: number;
};

export type Sheet = {
  id: string;
  name: string;
  cols: string[];
  rows: string[][];
  updatedAt: number;
};

export type TableAction = "create" | "set" | "addRow" | "addCol" | "rename";

export type TablePatch = {
  action: TableAction;
  name?: string;
  row?: number;
  col?: number;
  value?: string;
  values?: string[];
};

export type QueuedAction = {
  url: string;
  label: string;
};

export type WorkspaceState = {
  bots: Bot[];
  jobs: Job[];
  files: DeskFile[];
  memory: MemoryNote[];
  chat: Message[];
  desks: DeskSession[];
  sheets: Sheet[];
  queue: QueuedAction[];
  macros: Macro[];
  alwaysOn: boolean;
  /** Fluid mode: auto-run Sandbox XA1 actions on iOS right after the reply. Default on. */
  fluidMode?: boolean;
  modelMode?: ModelMode;
  showThinking?: boolean;
  locale: Locale;
};

export type OllamaConfig = {
  url: string;
  model: string;
  armed: boolean;
};

export type IosIntent = {
  text: string;
  textFr: string;
  url: string;
  app: string;
};

export type AgentResult = {
  reply: string;
  botId: BotId;
  openUrl?: string;
  openLabel?: string;
  job?: Omit<Job, "id" | "at">;
  delegatedTo?: BotId;
  memory?: string;
  desk?: DeskSession;
  sheet?: Sheet;
  sheetPatch?: { sheetId: string; patch: TablePatch };
  file?: DeskFile;
  tools?: AgentTool[];
  media?: MessageMedia;
  actions?: IosActionStep[];
  sources?: WebSource[];
  model?: string;
  autoOpen?: boolean;
  needsAi?: boolean;
  forceWeb?: boolean;
  queued?: AgentTool[];
};

export function assertNever(value: never, label: string): never {
  throw new Error(`Unhandled ${label}: ${String(value)}`);
}
