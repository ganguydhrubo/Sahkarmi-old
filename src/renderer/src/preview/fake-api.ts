// Sample data and a stand-in for the desktop bridge, used ONLY by the website preview.
// Every call is answered here in the browser: no AI runs, no file is read, nothing is saved.
import type {
  AgentEvent,
  ApprovalRequest,
  BotSummary,
  ConversationMessage,
  ConversationSnapshot,
} from "../../../shared/ipc";
import { createFakeBrowser } from "./fake-browser";
import { SEED } from "./seed";
import { SCREENS } from "./seed-screens";

type Loose = Record<string, unknown>;
type Listener = (event: AgentEvent) => void;

const agentListeners = new Set<Listener>();
function emit(event: AgentEvent): void {
  for (const listener of agentListeners) listener(event);
}

const clone = <T>(value: T): T => structuredClone(value);
const now = () => new Date().toISOString();
let counter = 0;
const nextId = (prefix: string) => `${prefix}-${++counter}`;

const bots: BotSummary[] = clone(SEED.bots);
const chats = new Map<string, ConversationSnapshot>(
  Object.entries(clone(SEED.conversations)).map(([botId, messages]) => [
    botId,
    { botId, threadId: `thread-${botId}`, activeTurnId: null, revision: 1, messages },
  ]),
);
let approvals: ApprovalRequest[] = clone(SEED.approvals);
const vaultLogins = [
  {
    id: "login-gst",
    origin: "https://services.gst.gov.in",
    label: "GST portal",
    usernameHint: "sh•••a",
    locked: false,
    createdAt: "2026-11-20T10:00:00.000Z",
    lastUsedAt: "2026-12-02T09:30:00.000Z",
  },
  {
    id: "login-mail",
    origin: "https://mail.rediff.com",
    label: "Office mail",
    usernameHint: "ac•••@rediffmail.com",
    locked: false,
    createdAt: "2026-11-25T10:00:00.000Z",
    lastUsedAt: null,
  },
];

function chat(botId: string): ConversationSnapshot {
  let found = chats.get(botId);
  if (!found) {
    found = { botId, threadId: null, activeTurnId: null, revision: 0, messages: [] };
    chats.set(botId, found);
  }
  return found;
}

function pushChat(botId: string, message: ConversationMessage): void {
  const current = chat(botId);
  const next = {
    ...current,
    revision: current.revision + 1,
    messages: [...current.messages, message],
  };
  chats.set(botId, next);
  const bot = bots.find((item) => item.id === botId);
  if (bot) {
    bot.preview = message.text.slice(0, 120);
    bot.updatedAt = message.createdAt;
  }
  emit({ type: "conversation", snapshot: clone(next) });
  emit({ type: "bots-changed", bots: clone(bots) });
}

/** The honest answer every preview coworker gives: it says what the real app would do. */
function previewReply(botId: string, text: string): void {
  const bot = bots.find((item) => item.id === botId);
  const name = bot?.name ?? "Your coworker";
  window.setTimeout(() => {
    pushChat(botId, {
      id: nextId("reply"),
      author: "assistant",
      source: "assistant",
      text:
        `This is a preview on the website, so no AI is running here.\n\n` +
        `In the real app, ${name} would now work on **"${text.slice(0, 140)}"** on your own computer: ` +
        `read your files, open the browser, write the result, and ask you before anything risky.\n\n` +
        `Download Sahkarmi (free) to give this job for real.`,
      createdAt: now(),
      status: "completed",
    });
  }, 900);
}

const seeded: Loose = {
  ...SEED.api,
  ...SCREENS,
  browser: createFakeBrowser(emit),
  agent: {
    ...(SEED.api.agent as Loose),
    listBots: async () => clone(bots),
    readConversation: async (botId: string) => clone(chat(botId)),
    createBot: async (input: Loose) => {
      const bot: BotSummary = {
        ...clone(SEED.bots[0]),
        id: nextId("coworker"),
        name: typeof input?.name === "string" && input.name ? input.name : "New coworker",
        role: typeof input?.role === "string" ? input.role : "",
        description: typeof input?.description === "string" ? input.description : "",
        preview: "No messages yet",
        updatedAt: null,
        threadId: null,
        ...(input ?? {}),
      } as BotSummary;
      bots.push(bot);
      emit({ type: "bots-changed", bots: clone(bots) });
      return clone(bot);
    },
    updateBot: async (input: Loose) => {
      const bot = bots.find((item) => item.id === input.botId);
      if (!bot) return null;
      const { botId: _botId, ...changes } = input;
      Object.assign(bot, changes);
      emit({ type: "bots-changed", bots: clone(bots) });
      return clone(bot);
    },
    deleteBot: async (botId: string) => {
      const index = bots.findIndex((item) => item.id === botId);
      if (index >= 0) bots.splice(index, 1);
      emit({ type: "bots-changed", bots: clone(bots) });
    },
    sendMessage: async (input: { botId: string; text: string }) => {
      const messageId = nextId("message");
      pushChat(input.botId, {
        id: messageId,
        author: "user",
        source: "user",
        text: input.text,
        createdAt: now(),
        status: "completed",
      });
      previewReply(input.botId, input.text);
      return { messageId, deliveries: [] };
    },
    listQueue: async (botId: string) => ({ botId, paused: false, deliveries: [] }),
    onEvent: (listener: Listener) => {
      agentListeners.add(listener);
      return () => agentListeners.delete(listener);
    },
  },
  approvals: {
    list: async () => clone(approvals),
    decide: async (input: Loose) => {
      const id = (input?.id ?? input?.approvalId ?? input) as string;
      const approved = input?.decision !== "rejected" && input?.status !== "rejected";
      approvals = approvals.map((item) =>
        item.id === id
          ? { ...item, status: approved ? "approved" : "rejected", decidedAt: now() }
          : item,
      ) as ApprovalRequest[];
      return clone(approvals);
    },
  },
  // Saved logins: sample entries only, kept in memory; no real password is ever here.
  vault: {
    list: async () => ({ available: true, logins: clone(vaultLogins) }),
    save: async (input: Loose) => {
      const address = String(input?.address ?? "").trim();
      const origin = address.startsWith("http") ? address : `https://${address}`;
      vaultLogins.push({
        id: nextId("login"),
        origin: URL.canParse(origin) ? new URL(origin).origin : origin,
        label: String(input?.label || address),
        usernameHint: "•••",
        locked: false,
        createdAt: now(),
        lastUsedAt: null,
      });
      return { available: true, logins: clone(vaultLogins) };
    },
    remove: async (id: string) => {
      const at = vaultLogins.findIndex((login) => login.id === id);
      if (at >= 0) vaultLogins.splice(at, 1);
      return { available: true, logins: clone(vaultLogins) };
    },
    importCsv: async () => ({ added: 0, skipped: 0, logins: clone(vaultLogins) }),
  },
  openExternal: async () => undefined,
  openUrl: async (url: string) => {
    if (typeof url === "string" && /^https:\/\//.test(url)) window.open(url, "_blank", "noopener");
  },
};

/**
 * An empty list that also answers any field with another empty list, so a screen that expects
 * "{ items: [] }" and one that expects "[]" both draw their empty state instead of failing.
 */
function emptyList(): unknown[] {
  return new Proxy([] as unknown[], {
    get(list, key, receiver) {
      if (typeof key === "symbol" || key in list) return Reflect.get(list, key, receiver);
      if (key === "then" || key === "toJSON") return undefined;
      return emptyList();
    },
  });
}

/** A call nobody seeded: listeners get an "off" function, lists are empty, the rest is null. */
function fallback(path: string): unknown {
  const name = path.slice(path.lastIndexOf(".") + 1);
  const fn = (..._args: unknown[]): unknown => {
    if (/^on[A-Z]/.test(name)) return () => undefined;
    if (/^pathsFor/.test(name)) return [];
    if (/^(list|installed|learned|audit|search|recent|history)/i.test(name) || /s$/.test(name)) {
      return Promise.resolve(emptyList());
    }
    return Promise.resolve(null);
  };
  return wrap(fn as unknown as Loose, path);
}

function wrap(target: Loose, path: string): unknown {
  return new Proxy(target, {
    get(obj, key, receiver) {
      if (typeof key === "symbol") return Reflect.get(obj, key, receiver);
      if (key in obj) {
        const value = obj[key];
        return value && typeof value === "object" && !Array.isArray(value)
          ? wrap(value as Loose, `${path}.${key}`)
          : value;
      }
      if (key === "then" || key === "toJSON") return undefined;
      return fallback(path ? `${path}.${key}` : key);
    },
  });
}

export function installPreviewApi(): void {
  Object.defineProperty(window, "sahkarmi", {
    configurable: true,
    value: wrap(seeded, ""),
  });
}
