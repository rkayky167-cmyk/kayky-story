import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  MessageSquareText,
  Package,
  Search,
  Send,
  ShoppingBag,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/products";

export const Route = createFileRoute("/pedidos")({
  head: () => ({
    meta: [
      { title: "Meus Pedidos — KAYKY STORY" },
      { name: "description", content: "Acompanhe seus pedidos pendentes e fale no chat de entrega." },
    ],
  }),
  component: OrdersPage,
});

interface ChatMessage {
  id: string;
  session_id: string;
  roblox_nick: string;
  sender: "cliente" | "admin";
  message: string;
  created_at: string;
}

interface CustomerOrder {
  id: string;
  codigo: string;
  roblox_nick: string;
  itens: Array<{ id?: string; name: string; category?: string; price: number; qty: number }>;
  total: number;
  status: string;
  created_at: string;
}

const CHAT_SESSION_KEY = "ks_chat_session_id";
const CHAT_NICK_KEY = "ks_chat_roblox_nick";

function getOrCreateChatSession(): string {
  let id = localStorage.getItem(CHAT_SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(CHAT_SESSION_KEY, id);
  }
  return id;
}

function OrdersPage() {
  const [nickInput, setNickInput] = useState("");
  const [activeNick, setActiveNick] = useState("");
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<CustomerOrder | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stored = (localStorage.getItem(CHAT_NICK_KEY) || "").trim().replace(/^@+/, "");
    if (stored) {
      setNickInput(stored);
      setActiveNick(stored);
    }
  }, []);

async function loadOrders(nick: string, silent = false) {
    if (!nick) return;
    if (!silent) setLoadingOrders(true);
    const { data, error } = await (supabase as any).rpc("get_orders_by_nick", { p_nick: nick });
    if (!silent) setLoadingOrders(false);
    if (error) {
      if (!silent) toast.error(`Erro ao buscar pedidos: ${error.message}`);
      return;
    }
    if (Array.isArray(data)) {
      setOrders(data);
    }
  }

  async function loadMessages(nick: string) {
    if (!nick) return;
    const { data } = await (supabase as any).rpc("get_chat_by_nick", { p_nick: nick });
    if (Array.isArray(data)) {
      setMessages(data);
    }
  }

useEffect(() => {
    if (!activeNick) return;
    loadOrders(activeNick);
    loadMessages(activeNick);

    const timer = setInterval(() => {
      if (document.hidden) return;
      loadOrders(activeNick, true);
      if (selectedOrder) {
        loadMessages(activeNick);
      }
    }, 6000);

    return () => clearInterval(timer);
  }, [activeNick, selectedOrder]);
    const timer = setInterval(() => {
      loadOrders(activeNick, true);
      loadMessages(activeNick);
    }, 4000);

    return () => clearInterval(timer);
  }, [activeNick]);

  useEffect(() => {
    if (selectedOrder) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, selectedOrder]);

  function handleSearchNick(e: FormEvent) {
    e.preventDefault();
    const clean = nickInput.trim().replace(/^@+/, "");
    if (clean.length < 3) {
      toast.error("Digite seu nick do Roblox (mínimo 3 letras).");
      return;
    }
    localStorage.setItem(CHAT_NICK_KEY, clean);
    setNickInput(clean);
    setActiveNick(clean);
    setSelectedOrder(null);
  }

  async function openOrderChat(order: CustomerOrder) {
    setSelectedOrder(order);
    await loadMessages(activeNick);
  }

  async function sendMessage(e: FormEvent, customBody?: string) {
    e.preventDefault();
    const body = (customBody ?? text).trim();
    if (!body || !activeNick) return;

    setSending(true);
    const existingSession = messages[0]?.session_id || getOrCreateChatSession();
    const finalMessage =
      selectedOrder && !body.includes(`#${selectedOrder.codigo}`)
        ? `[Pedido #${selectedOrder.codigo}] ${body}`
        : body;

    const { error } = await (supabase as any).from("chat_messages").insert({
      session_id: existingSession,
      roblox_nick: activeNick,
      sender: "cliente",
      message: finalMessage,
    });
    setSending(false);

    if (error) {
      toast.error("Não foi possível enviar. Confira se há um pedido registrado neste nick.");
      return;
    }

    if (!customBody) setText("");
    loadMessages(activeNick);
  }

  const pendingOrders = orders.filter((o) => o.status !== "entregue");
  const deliveredOrders = orders.filter((o) => o.status === "entregue");
  const orderAlreadyInChat = selectedOrder
    ? messages.some((m) => m.message.includes(`#${selectedOrder.codigo}`))
    : true;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full border border-border bg-card/70 px-3.5 py-1 text-xs font-semibold tracking-widest text-primary-glow">
            ACOMPANHAMENTO
          </span>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl">MEUS PEDIDOS</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Veja seus pedidos pendentes e abra o chat de entrega de cada compra.
          </p>
        </div>

        <form onSubmit={handleSearchNick} className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Seu nick no Roblox"
              value={nickInput}
              onChange={(e) => setNickInput(e.target.value)}
              className="w-full rounded-xl border border-input bg-card py-2.5 pl-9 pr-3 text-sm outline-hidden transition focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-secondary px-4 py-2.5 text-sm font-bold text-secondary-foreground transition hover:bg-accent active:scale-95"
          >
            <Search className="h-4 w-4" />
            Buscar
          </button>
        </form>
      </div>

      {!activeNick ? (
        <section className="mt-8 rounded-3xl border border-border bg-card p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-primary-glow">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-2xl">INFORME SEU NICK DO ROBLOX</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Digite acima o mesmo nick do Roblox usado na compra para listar seus pedidos pendentes e abrir o chat de entrega.
          </p>
        </section>
      ) : loadingOrders ? (
        <div className="mt-8 space-y-3">
          <div className="h-36 animate-pulse rounded-3xl bg-card" />
          <div className="h-36 animate-pulse rounded-3xl bg-card" />
        </div>
      ) : orders.length === 0 ? (
        <section className="mt-8 rounded-3xl border border-border bg-card p-8 text-center">
          <Package className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-3 font-display text-2xl">NENHUM PEDIDO ENCONTRADO</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Não encontramos pedidos registrados para <strong>@{activeNick}</strong>.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/bases" className="rounded-xl bg-secondary px-5 py-2.5 text-sm font-bold">
              Ver Bases
            </Link>
            <Link to="/brainrots" className="rounded-xl bg-gradient-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-glow">
              Ver Brainrots
            </Link>
          </div>
        </section>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div className={`space-y-6 ${selectedOrder ? "hidden lg:block" : "block"}`}>
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-400">
                  <Clock className="h-4 w-4" /> Pedidos Pendentes ({pendingOrders.length})
                </h2>
              </div>

              {pendingOrders.length === 0 ? (
                <div className="rounded-2xl border border-border bg-card/60 p-5 text-sm text-muted-foreground">
                  Você não tem nenhum pedido pendente no momento.
                </div>
              ) : (
                pendingOrders.map((order) => {
                  const isSelected = selectedOrder?.id === order.id;
                  return (
                    <div
                      key={order.id}
                      className={`rounded-3xl border p-5 transition ${
                        isSelected
                          ? "border-primary bg-card shadow-glow"
                          : "border-border bg-card hover:border-primary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-lg text-primary-glow">#{order.codigo}</span>
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400">
                            Pendente
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(order.created_at).toLocaleString("pt-BR", {
                            day: "2-digit",
                            month: "2-digit",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <ul className="mt-3 space-y-1 border-y border-border/60 py-3 text-sm">
                        {(order.itens ?? []).map((item, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="truncate text-muted-foreground">
                              <strong className="text-foreground">{item.qty}x</strong> {item.name}
                            </span>
                            <span className="shrink-0 font-semibold">
                              {formatPrice(Number(item.price) * Number(item.qty || 1))}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div>
                          <span className="block text-[11px] text-muted-foreground">Total</span>
                          <span className="text-lg font-bold text-primary-glow">
                            {formatPrice(Number(order.total))}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openOrderChat(order)}
                          className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-glow transition active:scale-95 sm:text-sm"
                        >
                          <MessageSquareText className="h-4 w-4" />
                          Chat de entrega
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>

            {deliveredOrders.length > 0 && (
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" /> Entregues ({deliveredOrders.length})
                </h2>
                {deliveredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-border/70 bg-card/60 p-4 opacity-90"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base">#{order.codigo}</span>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                          Entregue
                        </span>
                      </div>
                      <span className="text-sm font-bold text-emerald-400">
                        {formatPrice(Number(order.total))}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs text-muted-foreground">
                      {(order.itens ?? []).map((i) => `${i.qty}x ${i.name}`).join(", ")}
                    </p>
                  </div>
                ))}
              </section>
            )}
          </div>

          <div className={`${selectedOrder ? "block" : "hidden lg:block"}`}>
            {!selectedOrder ? (
              <div className="flex h-full min-h-[360px] flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/40 p-8 text-center">
                <MessageSquareText className="h-10 w-10 text-primary-glow" />
                <p className="mt-3 font-semibold">Selecione um pedido</p>
                <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                  Clique em <strong>"Chat de entrega"</strong> em qualquer pedido pendente ao lado para conversar com o vendedor.
                </p>
              </div>
            ) : (
              <section className="flex h-[72vh] min-h-[450px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-glow">
                <div className="flex items-center justify-between gap-2 border-b border-border bg-background/70 px-4 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="inline-flex items-center gap-1 rounded-xl bg-secondary px-2.5 py-1.5 text-xs font-bold lg:hidden"
                    >
                      <ArrowLeft className="h-4 w-4" /> Voltar
                    </button>
                    <div>
                      <h2 className="font-display text-base sm:text-lg">
                        ENTREGA #{selectedOrder.codigo}
                      </h2>
                      <p className="text-xs text-emerald-400">● Roblox: @{activeNick}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-400">
                    {formatPrice(Number(selectedOrder.total))}
                  </span>
                </div>

                {!orderAlreadyInChat && (
                  <div className="flex items-center justify-between gap-2 border-b border-border bg-primary/10 px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground">
                      Ainda não enviou o resumo deste pedido no chat?
                    </span>
                    <button
                      type="button"
                      disabled={sending}
                      onClick={(e) =>
                        sendMessage(
                          e,
                          `🛒 Olá! Vim acompanhar a entrega do Pedido #${selectedOrder.codigo} (${(selectedOrder.itens ?? []).map((i) => `${i.qty}x ${i.name}`).join(", ")}) — Total: ${formatPrice(Number(selectedOrder.total))}.`
                        )
                      }
                      className="shrink-0 rounded-lg bg-primary px-2.5 py-1.5 font-bold text-primary-foreground"
                    >
                      Enviar resumo
                    </button>
                  </div>
                )}

                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {messages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-muted-foreground">
                      Envie uma mensagem abaixo para combinar a entrega do pedido <strong>#{selectedOrder.codigo}</strong> no servidor.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const isClient = m.sender === "cliente";
                      return (
                        <div key={m.id} className={`flex flex-col ${isClient ? "items-end" : "items-start"}`}>
                          <div
                            className={`max-w-[84%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                              isClient
                                ? "bg-primary text-primary-foreground"
                                : "border border-border bg-background text-foreground"
                            }`}
                          >
                            {m.message}
                          </div>
                          <span className="mt-1 text-[10px] text-muted-foreground">
                            {isClient ? "Você" : "Vendedor"} ·{" "}
                            {new Date(m.created_at).toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                <form onSubmit={sendMessage} className="flex gap-2 border-t border-border bg-background/70 p-3">
                  <input
                    type="text"
                    placeholder={`Mensagem sobre o pedido #${selectedOrder.codigo}...`}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    className="flex-1 rounded-2xl border border-input bg-background px-3.5 py-2.5 text-sm outline-hidden transition focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={sending || !text.trim()}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </section>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
