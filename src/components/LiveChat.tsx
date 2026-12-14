import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, X, Send, Lock } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export interface ChatMessage {
  id: string;
  session_id: string;
  roblox_nick: string;
  sender: "cliente" | "admin";
  message: string;
  created_at: string;
}

const SESSION_KEY = "ks_chat_session_id";
const NICK_KEY = "ks_chat_roblox_nick";

export function getOrCreateChatSession(): string {
  let id = localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function LiveChat() {
  const [open, setOpen] = useState(false);
  const [savedNick, setSavedNick] = useState("");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const storedNick = localStorage.getItem(NICK_KEY) || "";
    if (storedNick) setSavedNick(storedNick);

    const handleOpenEvent = (e: Event) => {
      const custom = e as CustomEvent<{ nick?: string }>;
      if (custom.detail?.nick) {
        localStorage.setItem(NICK_KEY, custom.detail.nick);
        setSavedNick(custom.detail.nick);
      }
      setOpen(true);
    };
    window.addEventListener("ks-open-chat", handleOpenEvent);
    return () => window.removeEventListener("ks-open-chat", handleOpenEvent);
  }, []);

  async function loadMessages() {
    const sessionId = getOrCreateChatSession();
    const { data } = await (supabase as any).rpc("get_my_chat", { p_session_id: sessionId });
    if (Array.isArray(data)) setMessages(data);
  }

  useEffect(() => {
    if (!open || !savedNick) return;
    loadMessages();
    const timer = setInterval(loadMessages, 4000);
    return () => clearInterval(timer);
  }, [open, savedNick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !savedNick) return;
    setSending(true);
    const sessionId = getOrCreateChatSession();
    const { error } = await (supabase as any).from("chat_messages").insert({
      session_id: sessionId,
      roblox_nick: savedNick,
      sender: "cliente",
      message: body,
    });
    setSending(false);
    if (error) return toast.error("Chat disponível apenas após finalizar um pedido.");
    setText("");
    loadMessages();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Abrir chat do pedido"
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-gradient-primary px-4 py-3.5 text-sm font-bold text-primary-foreground shadow-glow transition hover:scale-105 active:scale-95"
      >
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
        <span>{open ? "Fechar" : "Chat"}</span>
      </button>

      {open && (
        <div className="fixed bottom-20 right-4 left-4 z-50 flex max-h-[75vh] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl sm:left-auto sm:w-96">
          <div className="flex items-center justify-between border-b border-border bg-background/80 px-4 py-3">
            <div>
              <p className="font-display text-base">CHAT KAYKY STORY</p>
              <p className="text-xs text-emerald-400">
                {savedNick ? `● Pedido de @${savedNick}` : "● Exclusivo pós-compra"}
              </p>
            </div>
          </div>

          {!savedNick ? (
            <div className="space-y-4 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary-glow">
                <Lock className="h-6 w-6" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Chat liberado após a compra</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Escolha seu item, finalize o pedido na loja e o chat abrirá automaticamente para combinarmos a entrega.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/bases"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-secondary py-2.5 text-xs font-bold text-secondary-foreground transition hover:bg-accent"
                >
                  Ver Bases
                </Link>
                <Link
                  to="/brainrots"
                  onClick={() => setOpen(false)}
                  className="rounded-xl bg-gradient-primary py-2.5 text-xs font-bold text-primary-foreground shadow-glow"
                >
                  Ver Brainrots
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
                {messages.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Envie uma mensagem abaixo sobre o seu pedido.
                  </p>
                ) : (
                  messages.map((m) => {
                    const isClient = m.sender === "cliente";
                    return (
                      <div key={m.id} className={`flex flex-col ${isClient ? "items-end" : "items-start"}`}>
                        <div
                          className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 ${
                            isClient
                              ? "bg-primary text-primary-foreground"
                              : "border border-border bg-background text-foreground"
                          }`}
                        >
                          {m.message}
                        </div>
                        <span className="mt-0.5 text-[10px] text-muted-foreground">
                          {isClient ? "Você" : "Admin"} ·{" "}
                          {new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-border bg-background/60 p-3">
                <input
                  type="text"
                  placeholder="Digite sua mensagem..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
// FIM DO LIVECHAT
