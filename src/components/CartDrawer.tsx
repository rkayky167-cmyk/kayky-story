import { Link } from "@tanstack/react-router";
import { Minus, Package, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart";
import { cartTotal } from "@/lib/cart-message";
import { formatPrice } from "@/lib/products";

export function CartButton() {
  const { count, setOpen } = useCart();
  return (
    <button
      type="button"
      aria-label="Abrir carrinho"
      onClick={() => setOpen(true)}
      className="relative ml-1 rounded-full bg-secondary p-2.5 text-secondary-foreground transition active:scale-95"
    >
      <ShoppingCart className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
          {count}
        </span>
      )}
    </button>
  );
}

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove, clear } = useCart();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="flex w-full flex-col border-border bg-background sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">CARRINHO</SheetTitle>
          <SheetDescription>Seus itens escolhidos na KAYKY STORY.</SheetDescription>
        </SheetHeader>
        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center text-muted-foreground">
            <ShoppingCart className="h-12 w-12 text-primary" />
            <p className="mt-3 font-semibold text-foreground">Seu carrinho está vazio</p>
          </div>
        ) : (
          <>
            <ul className="-mx-2 flex-1 space-y-3 overflow-y-auto px-2">
              {items.map((i) => {
                const hasLimit = typeof i.maxStock === "number";
                const atLimit = hasLimit && i.qty >= (i.maxStock as number);

                return (
                  <li
                    key={i.id}
                    className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-3"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                      {i.imageSrc ? (
                        <img
                          src={i.imageSrc}
                          alt={i.name}
                          className="h-full w-full object-cover"
                          onError={(e) => (e.currentTarget.style.display = "none")}
                        />
                      ) : (
                        <Package className="m-auto mt-5 h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{i.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {i.category === "bases" ? "Base" : "Brainrot"} · {formatPrice(i.price)}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          aria-label="Diminuir"
                          onClick={() => setQty(i.id, i.qty - 1)}
                          className="rounded-lg bg-secondary p-1.5 transition active:scale-95"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-6 text-center font-bold">{i.qty}</span>
                        <button
                          type="button"
                          aria-label="Aumentar"
                          disabled={atLimit}
                          onClick={() => {
                            if (atLimit) {
                              toast.error(`Máximo disponível: ${i.maxStock} un.`);
                              return;
                            }
                            setQty(i.id, i.qty + 1);
                          }}
                          className="rounded-lg bg-secondary p-1.5 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                        {atLimit && (
                          <span className="text-[11px] font-medium text-amber-400">
                            Máx. ({i.maxStock})
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label="Remover item"
                          onClick={() => remove(i.id)}
                          className="ml-auto rounded-lg p-1.5 text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-border pt-4">
              <div className="flex items-end justify-between">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-3xl font-bold text-primary-glow">{formatPrice(cartTotal(items))}</span>
              </div>
              <Link
                to="/pagamento/carrinho"
                onClick={() => setOpen(false)}
                className="mt-4 flex w-full items-center justify-center rounded-xl bg-gradient-primary px-4 py-3.5 text-sm font-bold text-primary-foreground shadow-glow active:scale-[0.98]"
              >
                Finalizar pedido
              </Link>
              <button
                type="button"
                onClick={clear}
                className="mt-2 w-full rounded-xl py-2.5 text-sm font-semibold text-muted-foreground"
              >
                Esvaziar carrinho
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
