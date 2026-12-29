import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ArrowUp,
  Check,
  Copy,
  Globe,
  LogOut,
  Menu,
  MessageSquarePlus,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
  Sparkles,
  Loader2,
  CircleCheck,
  CircleAlert,
} from "lucide-react";
import { DepofLogo } from "./DepofLogo";
import {
  extractLinks,
  loadChats,
  loadName,
  saveChats,
  saveName,
  titleFrom,
  uid,
  type Chat,
  type ChatMessage,
  type Feedback,
} from "@/lib/chats";

type Step = { id: string; label: string; tool: string; status: "running" | "done" | "error" };
type Live = { notes: string[]; steps: Step[]; leaving: boolean };

const SUGGESTIONS = [
  "Lista mis proyectos",
  "Hazme una web para mi tienda de ropa",
  "¿Qué es depof?",
  "Ver el TOP de websites",
];

function openLink(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function AttachImageGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 5.5h8l1.2 2H20a1.5 1.5 0 0 1 1.5 1.5v8A2.5 2.5 0 0 1 19 19.5H5A2.5 2.5 0 0 1 2.5 17V9A1.5 1.5 0 0 1 4 7.5h2.8L8 5.5Z" />
      <circle cx="12" cy="13" r="3.2" />
      <path d="M18 3v4M16 5h4" />
    </svg>
  );
}

/* ---------- Entrada solo con nombre ---------- */
function NameGate({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n) onEnter(n.slice(0, 60));
  };
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4">
      <form
        onSubmit={submit}
        className="depof-in w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-black p-6 shadow-2xl"
      >
        <div className="text-center">
          <DepofLogo className="text-3xl" />
          <p className="mt-2 text-sm text-muted-foreground">
            Tu agente de depof. Escribe tu nombre de depof para entrar.
          </p>
        </div>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          placeholder="Tu nombre en depof"
          aria-label="Tu nombre en depof"
          className="w-full rounded-xl border border-white/10 bg-zinc-950 px-4 py-3 text-sm outline-none transition focus:border-primary/60 focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
        >
          Entrar
        </button>
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          Sin cuenta ni contraseña. Ojo: el nombre no se verifica, así que cualquiera que escriba un
          nombre puede pedir cambios en espacios públicos de depof con él.
        </p>
      </form>
    </main>
  );
}

/* ---------- Texto que aparece palabra por palabra ---------- */
function Reveal({ text, animate }: { text: string; animate: boolean }) {
  const words = useMemo(() => text.split(/(\s+)/), [text]);
  const [count, setCount] = useState(animate ? 0 : words.length);
  useEffect(() => {
    if (!animate) {
      setCount(words.length);
      return;
    }
    setCount(0);
    const step = Math.max(1, Math.ceil(words.length / 90));
    const timer = setInterval(
      () =>
        setCount((c) => {
          if (c >= words.length) {
            clearInterval(timer);
            return c;
          }
          return c + step;
        }),
      22,
    );
    return () => clearInterval(timer);
  }, [words, animate]);
  const shown = count >= words.length ? text : words.slice(0, count).join("");
  return <Markdown text={shown} />;
}

function Markdown({ text }: { text: string }) {
  return (
    <div className="depof-md text-[15px] leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-zinc-300 underline decoration-zinc-500 underline-offset-2 hover:text-white"
            >
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

function LinkBar({ links }: { links: string[] }) {
  if (!links.length) return null;
  return (
    <div className="mt-2 flex gap-2 overflow-x-auto border-t border-white/10 pt-2 [scrollbar-width:none]">
      {links.map((url) => {
        let host = url;
        try {
          const u = new URL(url);
          host = u.host + (u.pathname !== "/" ? u.pathname : "");
        } catch {
          /* */
        }
        return (
          <button
            key={url}
            type="button"
            onClick={() => openLink(url)}
            title={url}
            className="depof-in flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-zinc-800/80 px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
          >
            <Globe className="size-3.5 text-zinc-400" />
            <span className="max-w-[220px] truncate">{host}</span>
          </button>
        );
      })}
    </div>
  );
}

function AssistantBubble({
  message,
  animate,
  onFeedback,
}: {
  message: ChatMessage;
  animate: boolean;
  onFeedback: (f: Feedback) => void;
}) {
  const [copied, setCopied] = useState(false);
  const links = useMemo(() => extractLinks(message.text), [message.text]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* */
    }
  };
  const iconBtn =
    "grid size-8 place-items-center rounded-lg text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200";
  return (
    <div className="depof-in flex max-w-[88%] flex-col items-start">
      <div className="rounded-2xl rounded-tl-md border border-white/10 bg-black px-4 py-3 text-zinc-100 shadow-lg">
        <Reveal text={message.text} animate={animate} />
        <LinkBar links={links} />
      </div>
      <div className="mt-1 flex items-center gap-0.5 pl-1">
        <button
          type="button"
          aria-label="Me gusta"
          aria-pressed={message.feedback === "like"}
          onClick={() => onFeedback(message.feedback === "like" ? null : "like")}
          className={`${iconBtn} ${message.feedback === "like" ? "text-primary" : ""}`}
        >
          <ThumbsUp
            className={`size-4 ${message.feedback === "like" ? "depof-pop fill-primary/25" : ""}`}
          />
        </button>
        <button
          type="button"
          aria-label="No me gusta"
          aria-pressed={message.feedback === "dislike"}
          onClick={() => onFeedback(message.feedback === "dislike" ? null : "dislike")}
          className={`${iconBtn} ${message.feedback === "dislike" ? "text-red-400" : ""}`}
        >
          <ThumbsDown
            className={`size-4 ${message.feedback === "dislike" ? "depof-pop fill-red-400/25" : ""}`}
          />
        </button>
        <button
          type="button"
          aria-label="Copiar respuesta"
          onClick={() => void copy()}
          className={iconBtn}
        >
          {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" />}
        </button>
      </div>
    </div>
  );
}

function LiveRun({ live }: { live: Live }) {
  const thinking = !live.notes.length && !live.steps.length;
  return (
    <div
      className={`flex max-w-[88%] flex-col items-start gap-2 ${live.leaving ? "depof-out" : ""}`}
    >
      {thinking && (
        <div
          className="depof-in flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-white/10 bg-black px-4 py-3.5"
          aria-label="Depof AI está pensando"
        >
          <span className="depof-dot" />
          <span className="depof-dot [animation-delay:.15s]" />
          <span className="depof-dot [animation-delay:.3s]" />
        </div>
      )}
      {live.notes.map((note, i) => (
        <div
          key={i}
          className="depof-in rounded-2xl rounded-tl-md border border-white/10 bg-black px-4 py-3 text-zinc-100"
        >
          <Reveal text={note} animate />
        </div>
      ))}
      {live.steps.length > 0 && (
        <div className="depof-in depof-glow w-full min-w-[240px] space-y-1.5 rounded-2xl border border-primary/15 bg-black/60 px-4 py-3 backdrop-blur">
          {live.steps.map((step) => (
            <div key={step.id} className="depof-in flex items-center gap-2 text-sm">
              {step.status === "running" ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
              ) : step.status === "done" ? (
                <CircleCheck className="size-4 shrink-0 text-primary/70" />
              ) : (
                <CircleAlert className="size-4 shrink-0 text-amber-400" />
              )}
              <span
                className={
                  step.status === "running" ? "depof-shimmer font-medium" : "text-zinc-400"
                }
              >
                {step.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- App ---------- */
export function ChatApp() {
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [live, setLive] = useState<Live | null>(null);
  const [animateId, setAnimateId] = useState<string | null>(null);
  const [sidebar, setSidebar] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setName(loadName());
    const c = loadChats();
    setChats(c);
    setActiveId(c[0]?.id ?? null);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) saveChats(chats);
  }, [chats, ready]);

  const active = chats.find((c) => c.id === activeId) ?? null;
  const busy = !!live;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [
    active?.messages.length,
    live?.notes.length,
    live?.steps.length,
    live?.steps.map((s) => s.status).join(),
  ]);

  const updateChat = (id: string, fn: (c: Chat) => Chat) =>
    setChats((list) =>
      list.map((c) => (c.id === id ? fn(c) : c)).sort((a, b) => b.updatedAt - a.updatedAt),
    );

  const send = async (raw: string) => {
    const text = raw.trim();
    const images = attachedImages;
    if ((!text && !images.length) || busy) return;
    setInput("");
    setAttachedImages([]);
    let chatId = activeId;
    const userMsg: ChatMessage = { id: uid(), role: "user", text, images, createdAt: Date.now() };
    let history: ChatMessage[];
    if (!active) {
      chatId = uid();
      history = [userMsg];
      const chat: Chat = {
        id: chatId,
        title: titleFrom(text || "Imagen adjunta"),
        updatedAt: Date.now(),
        messages: history,
      };
      setChats((list) => [chat, ...list]);
      setActiveId(chatId);
    } else {
      history = [...active.messages, userMsg];
      updateChat(active.id, (c) => ({ ...c, messages: history, updatedAt: Date.now() }));
    }
    const id = chatId!;
    const controller = new AbortController();
    abortRef.current = controller;
    setLive({ notes: [], steps: [], leaving: false });
    let finalText = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          name,
          messages: history.map((m) => ({ role: m.role, text: m.text, images: m.images })),
        }),
      });
      if (!res.ok || !res.body)
        throw new Error(
          ((await res.json().catch(() => ({}))) as { error?: string }).error ??
            "No pude conectarme.",
        );
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const ev = JSON.parse(line) as {
            type: string;
            text?: string;
            id?: string;
            label?: string;
            tool?: string;
            status?: Step["status"];
          };
          if (ev.type === "note" && ev.text)
            setLive((l) => l && { ...l, notes: [...l.notes, ev.text!] });
          else if (ev.type === "step" && ev.id)
            setLive((l) => {
              if (!l) return l;
              const step: Step = {
                id: ev.id!,
                label: ev.label ?? "Trabajando",
                tool: ev.tool ?? "",
                status: ev.status ?? "running",
              };
              const exists = l.steps.some((s) => s.id === step.id);
              return {
                ...l,
                steps: exists
                  ? l.steps.map((s) => (s.id === step.id ? step : s))
                  : [...l.steps, step],
              };
            });
          else if ((ev.type === "final" || ev.type === "error") && ev.text) finalText = ev.text;
        }
      }
    } catch (error) {
      finalText = controller.signal.aborted
        ? "Listo, me detuve. ¿Seguimos con otra cosa?"
        : (error as Error).message || "Tuve un problema al responder.";
    }
    // Al terminar: se borran las funciones y respuestas parciales, y entra la respuesta final.
    setLive((l) => l && { ...l, leaving: true });
    await new Promise((r) => setTimeout(r, 380));
    const reply: ChatMessage = {
      id: uid(),
      role: "assistant",
      text: finalText || "Listo. ¿Te ayudo con algo más?",
      createdAt: Date.now(),
    };
    setAnimateId(reply.id);
    updateChat(id, (c) => ({ ...c, messages: [...c.messages, reply], updatedAt: Date.now() }));
    setLive(null);
    abortRef.current = null;
  };

  const addImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files)
      .filter((file) => file.type.startsWith("image/"))
      .slice(0, 3 - attachedImages.length);
    const resized = await Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen."));
      reader.onload = () => {
        const original = String(reader.result ?? "");
        const maxDataUrlLength = 850_000;
        const supportedOriginal = /^data:image\/(jpeg|png|webp);base64,/.test(original);

        // Mantener los bytes originales cuando caben en el límite. Así no se
        // altera el color ni se pierde contenido por una conversión innecesaria.
        if (supportedOriginal && original.length <= maxDataUrlLength) {
          resolve(original);
          return;
        }

        const image = new window.Image();
        image.onerror = () => reject(new Error("La imagen no es válida o el navegador no pudo decodificarla."));
        image.onload = () => {
          let scale = Math.min(1, 1600 / Math.max(image.width, image.height));
          let quality = 0.9;
          let dataUrl = "";
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) return reject(new Error("No se pudo procesar la imagen."));
          for (let attempt = 0; attempt < 12; attempt++) {
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            context.clearRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = "#fff";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            dataUrl = canvas.toDataURL("image/jpeg", quality);
            if (dataUrl.length <= maxDataUrlLength) break;
            if (quality > 0.55) quality -= 0.1;
            else {
              scale *= 0.8;
              quality = 0.82;
            }
          }
          if (!dataUrl || dataUrl.length > maxDataUrlLength) {
            return reject(new Error("La imagen es demasiado grande para adjuntarla. Prueba con una captura más pequeña."));
          }
          resolve(dataUrl);
        };
        image.src = original;
      };
      reader.readAsDataURL(file);
    })));
    setAttachedImages((current) => [...current, ...resized].slice(0, 3));
  };

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void send(input);
    }
  };
  useEffect(() => {
    const t = textareaRef.current;
    if (t) {
      t.style.height = "auto";
      t.style.height = `${Math.min(t.scrollHeight, 160)}px`;
    }
  }, [input]);

  const newChat = () => {
    if (busy) return;
    setActiveId(null);
    setSidebar(false);
    setTimeout(() => textareaRef.current?.focus(), 50);
  };
  const deleteChat = (id: string) => {
    setChats((l) => l.filter((c) => c.id !== id));
    if (id === activeId) setActiveId(null);
  };
  const setFeedback = (msgId: string, f: Feedback) =>
    active &&
    updateChat(active.id, (c) => ({
      ...c,
      messages: c.messages.map((m) => (m.id === msgId ? { ...m, feedback: f } : m)),
    }));

  if (!ready) return <div className="min-h-dvh bg-background" />;
  if (!name)
    return (
      <NameGate
        onEnter={(n) => {
          saveName(n);
          setName(n);
        }}
      />
    );

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      {/* Historial */}
      <div
        className={`fixed inset-0 z-30 bg-black/60 transition-opacity md:hidden ${sidebar ? "opacity-100" : "pointer-events-none opacity-0"}`}
        onClick={() => setSidebar(false)}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-white/10 bg-zinc-950 transition-transform duration-300 md:static md:translate-x-0 ${sidebar ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-4">
          <DepofLogo className="text-xl" />
          <button
            type="button"
            className="grid size-8 place-items-center rounded-lg text-zinc-400 hover:bg-white/5 md:hidden"
            onClick={() => setSidebar(false)}
            aria-label="Cerrar historial"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="px-3">
          <button
            type="button"
            onClick={newChat}
            disabled={busy}
            className="flex w-full items-center gap-2 rounded-xl border border-white/10 bg-black px-3 py-2.5 text-sm font-medium transition hover:border-primary/40 disabled:opacity-50"
          >
            <MessageSquarePlus className="size-4 text-primary" />
            Chat nuevo
          </button>
        </div>
        <p className="px-4 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          Historial
        </p>
        <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
          {!chats.length && (
            <p className="px-2 py-3 text-xs text-zinc-500">Tus chats aparecerán aquí.</p>
          )}
          {chats.map((c) => (
            <div
              key={c.id}
              className={`group flex items-center rounded-lg ${c.id === activeId ? "bg-white/10" : "hover:bg-white/5"}`}
            >
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setActiveId(c.id);
                  setSidebar(false);
                  setAnimateId(null);
                }}
                className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-zinc-300"
              >
                {c.title}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => deleteChat(c.id)}
                aria-label={`Borrar ${c.title}`}
                className="mr-1 grid size-7 shrink-0 place-items-center rounded-md text-zinc-500 opacity-100 transition hover:text-red-400 md:opacity-0 md:group-hover:opacity-100"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t border-white/10 p-3">
          <div className="grid size-8 place-items-center rounded-full bg-primary/15 text-sm font-bold text-primary">
            {name.slice(0, 1).toUpperCase()}
          </div>
          <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
          <button
            type="button"
            onClick={() => {
              saveName("");
              setName("");
            }}
            aria-label="Cambiar de nombre"
            title="Cambiar de nombre"
            className="grid size-8 place-items-center rounded-lg text-zinc-500 hover:bg-white/5 hover:text-zinc-200"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      {/* Chat */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-white/10 bg-background/80 px-3 py-2.5 backdrop-blur">
          <button
            type="button"
            className="grid size-9 place-items-center rounded-lg text-zinc-300 hover:bg-white/5 md:hidden"
            onClick={() => setSidebar(true)}
            aria-label="Abrir historial"
          >
            <Menu className="size-5" />
          </button>
          <DepofLogo className="text-lg md:hidden" />
          <span className="hidden truncate text-sm text-zinc-400 md:block">
            {active?.title ?? "Chat nuevo"}
          </span>
          <button
            type="button"
            onClick={newChat}
            disabled={busy}
            className="ml-auto grid size-9 place-items-center rounded-lg text-zinc-300 hover:bg-white/5 disabled:opacity-40"
            aria-label="Chat nuevo"
          >
            <MessageSquarePlus className="size-5" />
          </button>
        </header>

        <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6">
            {!active && !busy && (
              <div className="depof-in flex flex-col items-center pt-[12vh] text-center">
                <div className="depof-glow grid size-16 place-items-center rounded-2xl border border-primary/20 bg-black">
                  <Sparkles className="size-7 text-primary" />
                </div>
                <h1 className="mt-5 text-2xl font-semibold">Hola, {name} 👋</h1>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  Soy Depof AI. Puedo ver tus proyectos, crear webs en depof y publicarlas. ¿Qué
                  hacemos hoy?
                </p>
                <div className="mt-6 grid w-full max-w-md gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s, i) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      style={{ animationDelay: `${120 + i * 60}ms` }}
                      className="depof-in rounded-xl border border-white/10 bg-black px-3 py-2.5 text-left text-sm text-zinc-300 transition hover:border-primary/40 hover:text-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {active?.messages.map((m) =>
              m.role === "user" ? (
                <div
                  key={m.id}
                  className="depof-in max-w-[85%] self-end whitespace-pre-wrap break-words rounded-2xl rounded-tr-md border border-white/10 bg-zinc-900 px-4 py-2.5 text-[15px] text-zinc-100"
                >
                  {m.images?.length ? (
                    <div className="mb-2 flex flex-wrap justify-end gap-2">
                      {m.images.map((src, index) => (
                        <img key={`${m.id}-${index}`} src={src} alt={`Imagen adjunta ${index + 1}`} className="max-h-48 max-w-[min(100%,240px)] rounded-xl border border-white/10 object-contain" />
                      ))}
                    </div>
                  ) : null}
                  {m.text}
                </div>
              ) : (
                <AssistantBubble
                  key={m.id}
                  message={m}
                  animate={m.id === animateId}
                  onFeedback={(f) => setFeedback(m.id, f)}
                />
              ),
            )}
            {live && <LiveRun live={live} />}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="mx-auto w-full max-w-3xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          {attachedImages.length > 0 && (
            <div className="mb-2 flex gap-2 overflow-x-auto rounded-xl border border-white/10 bg-black/70 p-2">
              {attachedImages.map((src, index) => (
                <div key={`${index}-${src.slice(-16)}`} className="relative shrink-0">
                  <img src={src} alt={`Vista previa ${index + 1}`} className="size-16 rounded-lg border border-white/10 bg-zinc-900 object-contain" />
                  <button type="button" onClick={() => setAttachedImages((items) => items.filter((_, i) => i !== index))} aria-label="Quitar imagen" className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full border border-white/15 bg-zinc-900 text-zinc-200 shadow"><X className="size-3.5" /></button>
                </div>
              ))}
              <span className="self-center px-1 text-xs text-zinc-500">{attachedImages.length}/3 imágenes</span>
            </div>
          )}
          <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={(e) => { void addImages(e.target.files); e.currentTarget.value = ""; }} />
          <div className="flex items-end gap-2 rounded-2xl border border-white/10 bg-black p-2 shadow-xl transition focus-within:border-primary/40">
            <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy || attachedImages.length >= 3} aria-label="Adjuntar imágenes" title="Adjuntar imágenes" className="group flex h-10 shrink-0 items-center gap-2 rounded-xl border border-primary/35 bg-primary/15 px-3 text-primary shadow-[0_0_18px_-8px_var(--primary)] transition hover:border-primary/70 hover:bg-primary/25 hover:shadow-[0_0_24px_-6px_var(--primary)] disabled:opacity-40">
              <AttachImageGlyph />
              <span className="text-xs font-semibold">Adjuntar</span>
            </button>
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder="Escríbele algo a Depof AI…"
              aria-label="Mensaje para Depof AI"
              className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] outline-none placeholder:text-zinc-500"
            />
            {busy ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Detener"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
              >
                <Square className="size-4 fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && !attachedImages.length}
                aria-label="Enviar"
                className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground transition hover:brightness-110 disabled:opacity-40"
              >
                <ArrowUp className="size-5" />
              </button>
            )}
          </div>
          <p className="mt-1.5 text-center text-[11px] text-zinc-600">
            Depof AI puede equivocarse. Revisa los cambios importantes.
          </p>
        </form>
      </main>
    </div>
  );
}
