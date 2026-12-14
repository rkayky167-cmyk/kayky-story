import { useState, type FormEvent } from "react";
import { Search, PackageCheck, Clock, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/products";

interface TrackedOrder {
  codigo: string;
  roblox_nick: string;
  itens: Array<{ name: string; qty: number; price: number }>;
  total: number;
  status: string;
  created_at: string;
}

export function OrderTracker() {
  const [nick, setNick] = useState("");
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    const clean = nick.trim().replace(/^@+/, "");
    if (clean.length < 3) {
      toast.error("Digite seu nick do Roblox (mínimo 3 letras).");
      return;
    }

    setLoading(true);
    const { data, error } = await (supabase as any).rpc("get_orders_by_nick", {
      p_nick: clean,
    });
    setLoading(false);
    setSearched(true);

    if (error) {
      toast.error("Não foi possível consultar agora.");
      return;
    }
    setOrders(Array.isArray(data) ? data : []);
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <span className="inline-block rounded-full border border-border bg-background/60 px-3.5 py-1 text-xs font-semibold tracking-widest text-primary-glow">
          RASTREAR ENTREGA
        </span>
        <h2 className="mt-3 font-display text-2xl sm:text-3xl">ACOMPANHE SEU PEDIDO</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Digite seu nick do Roblox para ver o status da sua compra na KAYKY STORY.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Seu nick no Roblox (ex.: kaykyaurax)"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              className="w-full rounded-xl border border-input bg-background py-3 pl-10 pr-4 text-sm outline-hidden transition focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? "Buscando..." : "Consultar"}
          </button>
        </form>

        {searched && !loading && (
          <div className="mt-6 space-y-3">
            {orders.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-background/50 p-4 text-center text-sm text-muted-foreground">
                Nenhum pedido encontrado para <strong>@{nick.trim().replace(/^@+/, "")}</strong>.
              </p>
            ) : (
              orders.map((order) => {
                const isDelivered = order.status === "entregue";
                const dateLabel = new Date(order.created_at).toLocaleString("pt-BR", {
                  day: "2-digit",
                  month: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={order.codigo}
                    className="rounded-2xl border border-border bg-background/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg text-primary-glow">
                        #{order.codigo}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          isDelivered
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-400"
                        }`}
                      >
                        {isDelivered ? (
                          <>
                            <PackageCheck className="h-3.5 w-3.5" /> Entregue
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" /> Aguardando entrega
                          </>
                        )}
                      </span>
                    </div>

                    <ul className="space-y-1 text-sm text-muted-foreground">
                      {(order.itens ?? []).map((item, idx) => (
                        <li key={idx}>
                          <strong className="text-foreground">{item.qty}x</strong> {item.name}
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center justify-between border-t border-border/60 pt-2 text-xs text-muted-foreground">
                      <span>{dateLabel}</span>
                      <span className="text-sm font-bold text-primary-glow">
                        {formatPrice(Number(order.total))}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </section>
  );
}
