// Historial de chats guardado en este navegador (localStorage).
export type Feedback = "like" | "dislike" | null;
export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  images?: string[];
  feedback?: Feedback;
  createdAt: number;
};
export type Chat = { id: string; title: string; updatedAt: number; messages: ChatMessage[] };

const CHATS_KEY = "depof-ai-chats";
const NAME_KEY = "depof-ai-name";

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

export function loadChats(): Chat[] {
  try {
    const raw = JSON.parse(localStorage.getItem(CHATS_KEY) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? (raw as Chat[]).filter((c) => c && typeof c.id === "string" && Array.isArray(c.messages))
      : [];
  } catch {
    return [];
  }
}
export function saveChats(chats: Chat[]) {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats.slice(0, 100)));
  } catch {
    /* almacenamiento lleno */
  }
}
export const loadName = () => {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
export const saveName = (name: string) => {
  try {
    if (name) localStorage.setItem(NAME_KEY, name);
    else localStorage.removeItem(NAME_KEY);
  } catch {
    /* */
  }
};

export const titleFrom = (text: string) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > 42 ? `${t.slice(0, 42)}…` : t || "Chat nuevo";
};

export function extractLinks(text: string): string[] {
  const found = text.match(/https?:\/\/[^\s<>()"'`\]]+/g) ?? [];
  const bare =
    text.match(
      /(?<![\w/.@-])[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:lovable\.app|depof\.app|netlify\.app|vercel\.app)(?:\/[^\s<>()"'`\]]*)?/gi,
    ) ?? [];
  const all = [...found, ...bare.map((b) => `https://${b}`)].map((u) =>
    u.replace(/[.,;:!?*_]+$/, ""),
  );
  return [...new Set(all)].slice(0, 8);
}
