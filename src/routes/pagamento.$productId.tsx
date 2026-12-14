import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, MessageCircle, MessageSquareText, ShieldCheck, User } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CHAT_NICK_KEY, getOrCreateChatSession } from "@/routes/chat";
import { fetchProductById, formatPrice, PIX_KEY, WHATSAPP_NUMBER } from "@/lib/products";

export const Route = createFileRoute("/pagamento/$productId")({
  head: () => ({
    meta: [
      { title: "Pagamento via Pix — KAYKY STORY" },
      { name: "description", content: "Pague seu item da KAYKY STORY via Pix e finalize pelo Chat do Site ou WhatsApp." },
      { property: "og:title", content: "Pagamento via Pix — KAYKY STORY" },
      { property: "og:description", content: "Pague seu item via Pix e finalize pelo Chat do Site ou WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PaymentPage,
});

function PaymentPage() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [robloxNick, setRobloxNick] = useState("");
  const [sending, setSending] = useState(false);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => fetchProductById(productId),
  });

  async function copyPixKey() {
    try {
      await navigator.clipboard.writeText(PIX_KEY);
      setCopied(true);
      toast.success("Chave Pix copiada!");
    } catch {
      toast.error("Não foi possível copiar. Toque e segure a chave para copiar.");
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <div className="h-[30rem] animate-pulse rounded-3xl bg-card" />
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <section className="rounded-3xl border border-border bg-card p-8">
          <h1 className="font-display text-3xl">ITEM NÃO ENCONTRADO</h1>
          <p className="mt-3 text-muted-foreground">Este item não está mais disponível para pagamento.</p>
          <Link to="/" className="mt-6 inline-block rounded-full bg-secondary px-5 py-2 text-sm font-semibold">
            Voltar ao início
          </Link>
        </section>
      </main>
    );
  }

  const categoryPath = product.category === "bases" ? "/bases" : "/brainrots";
  const categoryName = product.category === "bases" ? "Bases" : "Brainrots";
  const isOut = product.estoque <= 0;
  const cleanNick = robloxNick.trim().replace(/^@+/, "");
  const isNickValid = cleanNick.length >= 3;

  async function handleConfirmOrder(channel: "whatsapp" | "chat") {
    if (!product) return;
    if (!isNickValid) {
      toast.error("Digite seu nick do Roblox (mínimo 3 letras) antes de continuar.");
      document.getElementById("roblox-nick")?.focus();
      return;
    }

    setSending(true);
    const orderCode = `KS-${Math.floor(1000 + Math.random() * 9000)}`;

    const { error: orderError } = await (supabase as any).from("orders").insert({
      codigo: orderCode,
      roblox_nick: cleanNick,
      itens: [
        {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          qty: 1,
        },
      ],
      total: product.price,
      status: "pendente",
    });

    if (orderError) {
      setSending(false);
      toast.error(`Erro ao registrar pedido: ${orderError.message}`);
      return;
    }

    const label = product.category === "bases" ? "a base" : "o brainrot";

    if (channel === "chat") {
      const sessionId = getOrCreateChatSession();
      localStorage.setItem(CHAT_NICK_KEY, cleanNick);
      const chatMsg = `🛒 NOVO PEDIDO #${orderCode}\nItem: ${product.name} (${categoryName})\nValor: ${formatPrice(product.price)}\nNick no Roblox: @${cleanNick}\n\nJá fiz o Pix e estou aguardando a entrega!`;
      const { error: chatError } = await (supabase as any).from("chat_messages").insert({
        session_id: sessionId,
        roblox_nick: cleanNick,
        sender: "cliente",
        message: chatMsg,
      });

      if (chatError) {
        setSending(false);
        toast.error(`Pedido #${orderCode} salvo, mas houve erro ao abrir o chat: ${chatError.message}`);
        return;
      }

      setSending(false);
      toast.success(`Pedido #${orderCode} enviado!`);
      navigate({ to: "/pedidos" as any });
      return;
    }

    const msg = `Olá! Já paguei via Pix ${label} "${product.name}" por ${formatPrice(product.price)} na KAYKY STORY.\nPedido: #${orderCode}\nNick no Roblox: @${cleanNick}\n\nVou enviar o comprovante.`;
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

    setSending(false);
    const win = window.open(waUrl, "_blank", "noopener,noreferrer");
    if (!win) window.location.href = waUrl;
  }

  if (isOut) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <section className="rounded-3xl border border-destructive/40 bg-card p-8">
          <h1 className="font-display text-3xl text-destructive">ITEM ESGOTADO</h1>
          <p className="mt-3 text-muted-foreground">
            O item <strong>{product.name}</strong> acabou de esgotar e não está disponível para Pix no momento.
          </p>
          <Link to={categoryPath} className="mt-6 inline-block rounded-full bg-secondary px-5 py-2 text-sm font-semibold">
            Voltar para {categoryName}
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <Link
        to={categoryPath}
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Voltar para {categoryName}
      </Link>

      <section className="mt-5 rounded-3xl border border-border bg-card p-5 shadow-glow sm:p-8">
        <span className="inline-block rounded-full border border-border bg-background/60 px-4 py-1 text-xs font-semibold tracking-widest text-primary-glow">
          PAGAMENTO VIA PIX
        </span>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl">FINALIZAR COMPRA</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Informe seu nick do Roblox, faça o Pix e escolha finalizar pelo Chat do Site ou pelo WhatsApp.
        </p>

        <div className="mt-6 rounded-2xl border border-border bg-background/60 p-4">
          <p className="text-xs font-semibold tracking-widest text-muted-foreground">{categoryName.toUpperCase()}</p>
          <h2 className="mt-1 font-semibold leading-tight">{product.name}</h2>
          <p className="mt-3 text-3xl font-bold text-primary-glow">{formatPrice(product.price)}</p>
        </div>

        <div className="mt-6">
          <label htmlFor="roblox-nick" className="flex items-center gap-1.5 text-sm font-semibold">
            <User className="h-4 w-4 text-primary-glow" /> Seu nick no Roblox <span className="text-destructive">*</span>
          </label>
          <input
            id="roblox-nick"
            type="text"
            placeholder="Ex.: kaykyaurax"
            value={robloxNick}
            onChange={(e) => setRobloxNick(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-input bg-background px-4 py-3 text-sm outline-hidden transition focus:border-primary"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            Usaremos este usuário para entregar seu item no servidor.
          </p>
        </div>

        <div className="mt-6">
          <label htmlFor="pix-key" className="text-sm font-semibold">Chave Pix da loja</label>
          <div className="mt-2 rounded-2xl border border-border bg-background/60 p-4">
            <code id="pix-key" className="block break-all text-xs leading-relaxed text-foreground sm:text-sm">{PIX_KEY}</code>
          </div>
          <button
            type="button"
            onClick={copyPixKey}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm font-bold text-secondary-foreground transition hover:bg-accent active:scale-[0.98]"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Chave copiada!" : "Copiar chave Pix"}
          </button>
        </div>

        <div className="mt-6 space-y-2.5">
          {!isNickValid && (
            <p className="text-center text-xs font-medium text-amber-400">
              Preencha seu @nick do Roblox acima para liberar os botões de envio.
            </p>
          )}
          <button
            type="button"
            disabled={sending}
            onClick={() => handleConfirmOrder("chat")}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-center text-sm font-bold transition active:scale-[0.98] disabled:opacity-60 ${
              isNickValid
                ? "bg-gradient-primary text-primary-foreground shadow-glow"
                : "bg-muted text-muted-foreground opacity-75"
            }`}
          >
            <MessageSquareText className="h-5 w-5 shrink-0" />
            {sending ? "Enviando..." : "Finalizar pelo Chat do Site (sem WhatsApp)"}
          </button>

          <button
            type="button"
            disabled={sending}
            onClick={() => handleConfirmOrder("whatsapp")}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-center text-sm font-bold transition active:scale-[0.98] disabled:opacity-60 ${
              isNickValid
                ? "bg-secondary text-secondary-foreground hover:bg-accent"
                : "bg-muted/50 text-muted-foreground opacity-75"
            }`}
          >
            <MessageCircle className="h-5 w-5 shrink-0 text-emerald-400" />
            Finalizar pelo WhatsApp (opcional)
          </button>
        </div>

        <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" />
          Você pode combinar a entrega direto na aba Pedidos do site ou enviar o comprovante pelo WhatsApp.
        </p>
      </section>
    </main>
  );
}
// FIM DO PAGAMENTO PRODUTO
