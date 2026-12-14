import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Lock, MessageSquareText, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chat do Pedido — KAYKY STORY" },
      { name: "description", content: "Converse diretamente com o vendedor sobre a entrega do seu pedido." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ChatPage,
});

export interface ChatMessage {
  id: string;
  session_id: string;
  roblox_nick: string;
  sender: "cliente" | "admin";
  message: string;
  created_at: string;
}

export const CHAT_SESSION_KEY = "ks_chat_session_id";
export const CHAT_NICK_KEY = "ks_chat_roblox_nick";

export function getOrCreateChatSession(): string {
  let id = localStorage.getItem(CHAT_SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CHAT_SESSION_KEY, id);
  }
  return id;
}

function ChatPage() {
  const [savedNick, setSavedNick] = useState("");
  const [text, setText] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const storedNick = localStorage.getItem(CHAT_NICK_KEY) || "";
    if (storedNick) setSavedNick(storedNick);
  }, []);

  async function loadMessages(nick: string) {
    const { data } = await (supabase as any).rpc("get_chat_by_nick", { p_nick: nick });
    if (Array.isArray(data)) setMessages(data);
  }

  useEffect(() => {
    if (!savedNick) return;
    loadMessages(savedNick);
    const timer = setInterval(() => loadMessages(savedNick), 3500);
    return () => clearInterval(timer);
  }, [savedNick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body || !savedNick) return;

    setSending(true);
    const sessionId = messages[0]?.session_id || getOrCreateChatSession();
    const { error } = await (supabase as any).from("chat_messages").insert({
      session_id: sessionId,
      roblox_nick: savedNick,
      sender: "cliente",
      message: body,
    });
    setSending(false);

    if (error) {
      toast.error("Chat disponível apenas após finalizar um pedido.");
      return;
    }

    setText("");
    loadMessages(savedNick);
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-6 sm:py-10">
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar para a loja
        </Link>
        <Link
          to={"/pedidos" as any}
          className="text-sm font-semibold text-primary-glow hover:underline"
        >
          Ver meus pedidos →
        </Link>
      </div>

      {!savedNick ? (
        <section className="mt-5 rounded-3xl border border-border bg-card p-8 text-center shadow-glow">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary-glow">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl sm:text-3xl">CHAT LIBERADO APÓS A COMPRA</h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Escolha seu item, finalize o pedido na loja pelo Chat do Site e esta página abrirá automaticamente para combinarmos a entrega.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/bases"
              className="rounded-xl bg-secondary px-5 py-3 text-sm font-bold text-secondary-foreground transition hover:bg-accent"
            >
              Ver Bases
            </Link>
            <Link
              to="/brainrots"
              className="rounded-xl bg-gradient-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-glow"
            >
              Ver Brainrots
            </Link>
          </div>
        </section>
      ) : (
        <section className="mt-5 flex h-[72vh] min-h-[440px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-glow">
          <div className="flex items-center justify-between border-b border-border bg-background/70 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-display text-lg sm:text-xl">CHAT DO PEDIDO</h1>
                <p className="text-xs text-emerald-400">● Conectado como @{savedNick}</p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {messages.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Envie uma mensagem abaixo para falar com o vendedor sobre sua entrega.
              </p>
            ) : (
              messages.map((m) => {
                const isClient = m.sender === "cliente";
                return (
                  <div key={m.id} className={`flex flex-col ${isClient ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        isClient
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background text-foreground"
                      }`}
                    >
                      {m.message}
                    </div>
                    <span className="mt-1 text-[11px] text-muted-foreground">
                      {isClient ? "Você" : "Vendedor"} ·{" "}
                      {new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={sendMessage} className="flex gap-2 border-t border-border bg-background/70 p-3 sm:p-4">
            <input
              type="text"
              placeholder="Digite sua mensagem para o vendedor..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 rounded-2xl border border-input bg-background px-4 py-3 text-sm outline-hidden transition focus:border-primary"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-50"
            >
              <Send className="h-5 w-5" />
            </button>
          </form>
        </section>
      )}
    </main>
  );
}
// FIM DO CHAT PAGE
