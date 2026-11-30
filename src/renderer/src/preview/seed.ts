// Sample business shown in the website preview. All names, firms and numbers are made up.
import type { ApprovalRequest, BotSummary, ConversationMessage } from "../../../shared/ipc";

const WORKSPACE = "my-business";
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

function bot(
  id: string,
  name: string,
  role: string,
  description: string,
  avatarShape: BotSummary["avatarShape"],
  avatarColor: BotSummary["avatarColor"],
  preview: string,
  minutes: number,
  avatarModel: BotSummary["avatarModel"],
): BotSummary {
  return {
    id,
    workspaceId: WORKSPACE,
    name,
    role,
    description,
    notifications: true,
    model: "opencode-free",
    reasoningEffort: "medium",
    avatarShape,
    avatarColor,
    threadId: `thread-${id}`,
    workspacePath: `C:\\Sahkarmi\\Coworkers\\${id}`,
    preview,
    updatedAt: minutesAgo(minutes),
    avatarModel,
  };
}

const BOTS: BotSummary[] = [
  bot(
    "asha",
    "Asha",
    "Team lead",
    "Splits big jobs across the team and reports back in plain words.",
    "blob",
    "orange",
    "Three things need you today.",
    4,
    "startup",
  ),
  bot(
    "gst-accountant",
    "Kabir",
    "GST accountant",
    "Checks purchase bills against GSTR-2B and prepares the monthly working.",
    "squircle",
    "green",
    "October working is ready. 3 bills do not match.",
    22,
    "mailer",
  ),
  bot(
    "sales-follow-up",
    "Meera",
    "Sales follow-up",
    "Follows up on quotations and keeps the lead sheet up to date.",
    "cloud",
    "violet",
    "7 quotations are waiting for a reply.",
    41,
    "outreach",
  ),
  bot(
    "researcher",
    "Dev",
    "Web research",
    "Reads the web in the built-in browser and brings back sources.",
    "hex",
    "blue",
    "Two suppliers changed their price list.",
    65,
    "whatsapp",
  ),
  bot(
    "social",
    "Tara",
    "Social media",
    "Drafts posts and waits for your approval before anything is published.",
    "teardrop",
    "magenta",
    "Diwali offer post is drafted.",
    90,
    "publisher",
  ),
];

function message(
  id: string,
  author: ConversationMessage["author"],
  text: string,
  minutes: number,
): ConversationMessage {
  return {
    id,
    author,
    source: author === "user" ? "user" : "assistant",
    text,
    createdAt: minutesAgo(minutes),
    status: "completed",
  };
}

const CONVERSATIONS: Record<string, ConversationMessage[]> = {
  asha: [
    message("a1", "user", "Good morning. What needs me today?", 6),
    message(
      "a2",
      "assistant",
      "Three things need you today:\n\n" +
        "1. **Approve** Kabir's GST working for October. 3 purchase bills do not match GSTR-2B.\n" +
        "2. **Read** Dev's supplier note. Two price lists changed.\n" +
        "3. **Pick** the day for the Diwali offer post. Tara has the draft ready.\n\n" +
        "Meera is following up on 7 quotations by herself. Nothing is sent without your OK.",
      4,
    ),
  ],
  "gst-accountant": [
    message("g1", "user", "Match October purchase bills with GSTR-2B and tell me what is off.", 30),
    message(
      "g2",
      "assistant",
      "Done. I read 46 bills from the **Purchases/October** folder and the GSTR-2B file.\n\n" +
        "| Result | Bills |\n|---|---|\n| Matched | 43 |\n| Amount differs | 2 |\n| Not in GSTR-2B | 1 |\n\n" +
        "The working is saved as `GST-October-working.xlsx`. Please check the 3 bills before filing; " +
        "I have not filed anything.",
      22,
    ),
  ],
  "sales-follow-up": [
    message("s1", "user", "Which quotations are still open?", 50),
    message(
      "s2",
      "assistant",
      "7 quotations are waiting for a reply, the oldest is 9 days old. " +
        "I drafted a short follow-up for each one. They are waiting in **Approvals**; I send only after you allow it.",
      41,
    ),
  ],
  researcher: [
    message("r1", "user", "Check our top five suppliers for new price lists.", 80),
    message(
      "r2",
      "assistant",
      "Two of the five changed their price list this week. I saved both PDFs and a one-page comparison in the shared files, with the web links I used.",
      65,
    ),
  ],
  social: [
    message("t1", "user", "Draft a Diwali offer post for our shop page.", 100),
    message(
      "t2",
      "assistant",
      "Draft is ready with two picture options. I will publish only after you approve it.",
      90,
    ),
  ],
};

const APPROVALS: ApprovalRequest[] = [
  {
    id: "approval-1",
    botId: "sales-follow-up",
    title: "Send 7 follow-up emails",
    details: "Short follow-up on open quotations, one email to each customer.",
    category: "external_message" as ApprovalRequest["category"],
    amount: null,
    status: "pending" as ApprovalRequest["status"],
    createdAt: minutesAgo(40),
    decidedAt: null,
    note: null,
    kind: "action",
    workspaceId: WORKSPACE,
  },
  {
    id: "approval-2",
    botId: "social",
    title: "Publish the Diwali offer post",
    details: "Post the approved draft on the shop page.",
    category: "publication" as ApprovalRequest["category"],
    amount: null,
    status: "pending" as ApprovalRequest["status"],
    createdAt: minutesAgo(88),
    decidedAt: null,
    note: null,
    kind: "action",
    workspaceId: WORKSPACE,
  },
];

const POLICY = {
  levels: {
    research: "auto",
    file_read: "auto",
    file_create: "workspace",
    file_modify: "workspace",
    file_delete: "ask",
    shell: "ask",
    browser_navigation: "auto",
    browser_interaction: "auto",
    desktop_control: "ask",
    downloads: "workspace",
    external_messages: "ask",
    publication: "ask",
    business_actions: "ask",
    payments: "ask",
    account_settings: "ask",
    official_forms: "ask",
    app_updates: "auto",
  },
  grants: [],
  autoMode: false,
};

const USAGE = {
  generatedAt: new Date().toISOString(),
  providers: [],
  days: [],
  bots: [],
  alerts: [],
  ledgerSince: new Date().toISOString().slice(0, 10),
};

const UPDATE = {
  phase: "up-to-date",
  currentVersion: "0.37.0",
  availableVersion: null,
  progress: null,
  checkedAt: new Date().toISOString(),
  message: null,
};

const RUNTIME = {
  phase: "idle",
  currentVersion: null,
  availableVersion: null,
  progress: null,
  checkedAt: null,
  message: null,
  tools: [],
};

const STATUS = {
  phase: "ready",
  cliVersion: null,
  auth: null,
  providers: [
    { id: "opencode", state: "available", version: "1.0.0", message: null },
    { id: "codex", state: "not-installed", version: null, message: null },
    { id: "claude", state: "not-installed", version: null, message: null },
    { id: "antigravity", state: "not-installed", version: null, message: null },
  ],
  capabilities: { chat: "ready", browser: "ready", computerUse: "ready" },
  message: null,
  fullAccess: false,
};

const MODELS = [
  {
    id: "opencode-free",
    name: "Free AI",
    description: "Built in. No account and no payment needed.",
    defaultReasoningEffort: "medium",
    supportedReasoningEfforts: ["low", "medium", "high"],
  },
];

const always =
  <T>(value: T) =>
  async () =>
    structuredClone(value);

export const SEED = {
  bots: BOTS,
  conversations: CONVERSATIONS,
  approvals: APPROVALS,
  api: {
    getAppInfo: always({ name: "Sahkarmi", version: "0.37.0", platform: "win32" }),
    getSetupState: always({ completed: true, preferredProvider: "opencode" }),
    saveSetup: async (input: { preferredProvider?: string }) => ({
      completed: true,
      preferredProvider: input?.preferredProvider ?? "opencode",
    }),
    getMacPermissions: always({ screenRecording: "granted", accessibility: "granted" }),
    requestMacPermission: always({ screenRecording: "granted", accessibility: "granted" }),
    setTheme: always(undefined),
    agent: {
      refreshModels: always([]),
      getStatus: always(STATUS),
      getUsage: always({ limits: [] }),
      listModels: always(MODELS),
      chooseAttachments: always([]),
      onAttachmentImport: () => () => undefined,
      discardDraftAttachment: always(undefined),
      openAttachment: always(undefined),
      setMessageReaction: always(undefined),
      cancelQueuedMessage: always(undefined),
      sendQueuedNow: always(undefined),
      setQueuePaused: always(undefined),
      interrupt: always(undefined),
      respondToPrompt: always(undefined),
    },
    browser: {
      listTabs: always([]),
      getControlState: always({ sessions: [] }),
      getTakeover: always({ humanInControl: false, requests: [] }),
      takeOver: always({ humanInControl: true, requests: [] }),
      handBack: always({ humanInControl: false, requests: [] }),
      preview: always(null),
      listSecureInputs: always([]),
    },
    team: {
      listWorkspaces: always({
        workspaces: [
          { id: WORKSPACE, name: "My Business", createdAt: "2026-10-01", ceoBotId: "asha" },
        ],
        activeWorkspaceId: WORKSPACE,
      }),
    },
    permissions: {
      get: always(POLICY),
      setLevel: always(POLICY),
      addGrant: always(POLICY),
      revokeGrant: always(POLICY),
      audit: always([]),
      clearAudit: always(undefined),
      setAutoMode: always(POLICY),
    },
    providerSetup: { list: always([]) },
    usage: { overview: always(USAGE), refresh: always(USAGE), clear: always(USAGE) },
    features: { list: always([]), setEnabled: always([]) },
    files: {
      list: always({ root: "C:\\Sahkarmi\\Shared", directory: "", entries: [] }),
    },
    knowledge: {
      search: always({ hits: [], kbIds: [] }),
      pathsForFiles: () => [],
      semanticStatus: always(null),
    },
    update: { getStatus: always(UPDATE), check: always(UPDATE) },
    aiRuntime: { getStatus: always(RUNTIME), check: always(RUNTIME), update: always(RUNTIME) },
    maintenance: {
      exportData: always({ saved: false }),
      exportDiagnostics: always({ saved: false }),
    },
  } as Record<string, unknown>,
};
