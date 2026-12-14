import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Copy, MessageCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { cartReceiptLink, cartTotal } from "@/lib/cart-message";
import { formatPrice, PIX_KEY } from "@/lib/products";

export const Route = createFileRoute("/pagamento/carrinho")({
  head: () => ({
    meta: [
      { title: "Finalizar pedido — KAYKY STORY" },
      { name: "description", content: "Pague seu pedido da KAYKY STORY via Pix e envie o comprovante pelo WhatsApp." },
      { property: "og:title", content: "Finalizar pedido — KAYKY STORY" },
      { property: "og:description", content: "Pague seu pedido via Pix e envie o comprovante pelo WhatsApp." },
    ],
  }),
  component: CartPayment,
});

function CartPayment() {
  const { items } = useCart();
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(PIX_KEY); setCopied(true); toast.success("Chave Pix copiada!"); }
    catch { toast.error("Não foi possível copiar. Toque e segure a chave para copiar."); }
  }
  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10 text-center">
        <section className="rounded-3xl border border-border bg-card p-8">
          <h1 className="font-display text-3xl">CARRINHO VAZIO</h1>
          <p className="mt-3 text-muted-foreground">Adicione itens antes de finalizar o pedido.</p>
          <Link to="/" className="mt-6 inline-block rounded-full bg-secondary px-5 py-2 text-sm font-semibold">Voltar ao início</Link>
        </section>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <section className="rounded-3xl border border-border bg-card p-5 shadow-glow sm:p-8">
        <span className="inline-block rounded-full border border-border bg-background/60 px-4 py-1 text-xs font-semibold tracking-widest text-primary-glow">PAGAMENTO VIA PIX</span>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl">FINALIZAR PEDIDO</h1>
        <p className="mt-2 text-sm text-muted-foreground">Confira os itens e faça o Pix com o valor total exato.</p>
        <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-background/60">
          {items.map((i) => (
            <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 p-3 text-sm">
              <span className="min-w-0"><b>{i.qty}x</b> {i.name} <span className="text-muted-foreground">· {formatPrice(i.price)} cada</span></span>
              <span className="font-semibold">{formatPrice(i.price * i.qty)}</span>
            </li>
          ))}
          <li className="flex items-end justify-between p-4">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="text-3xl font-bold text-primary-glow">{formatPrice(cartTotal(items))}</span>
          </li>
        </ul>
        <div className="mt-6">
          <label htmlFor="pix-key" className="text-sm font-semibold">Sua chave Pix</label>
          <div className="mt-2 rounded-2xl border border-border bg-background/60 p-4">
            <code id="pix-key" className="block break-all text-sm">{PIX_KEY}</code>
          </div>
          <button type="button" onClick={copy} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-secondary px-4 py-3 text-sm font-bold text-secondary-foreground active:scale-[0.98]">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Chave copiada!" : "Copiar chave Pix"}
          </button>
        </div>
        <a href={cartReceiptLink(items)} target="_blank" rel="noreferrer" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3.5 text-sm font-bold text-primary-foreground shadow-glow active:scale-[0.98]">
          <MessageCircle className="h-5 w-5 shrink-0" /> Já paguei, enviar pedido e comprovante
        </a>
        <p className="mt-4 flex items-start justify-center gap-2 text-center text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary-glow" /> O WhatsApp abrirá com a lista de itens e o total. Envie a foto do comprovante na conversa.
        </p>
      </section>
    </main>
  );
}
