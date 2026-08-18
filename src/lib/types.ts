export type Locale = "en" | "fr";

export type WorkspaceTab = "chat" | "team" | "iphone" | "desk";

export type JobStatus = "queued" | "working" | "needs_you" | "done" | "rejected";

export type MessageRole = "user" | "bot" | "system";

export type Message = {
  id: string;
  role: MessageRole;
  text: string;
  at: number;
  openUrl?: string;
  openLabel?: string;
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

export type WorkspaceState = {
  bots: Bot[];
  jobs: Job[];
  files: DeskFile[];
  memory: MemoryNote[];
  chat: Message[];
  desks: DeskSession[];
  alwaysOn: boolean;
  locale: Locale;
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
};

export function assertNever(value: never, label: string): never {
  throw new Error(`Unhandled ${label}: ${String(value)}`);
}
