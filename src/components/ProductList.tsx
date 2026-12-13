import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { MessageCircle, PackageOpen } from "lucide-react";
import { fetchProducts, formatPrice, productsKey, whatsappLink, type Category } from "@/lib/products";

export function ProductList({ category, title }: { category: Category; title: string }) {
  const { data, isLoading, error } = useQuery({ queryKey: productsKey(category), queryFn: () => fetchProducts(category) });
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl sm:text-5xl text-primary-glow">{title}</h1>
      <p className="mt-2 text-muted-foreground">Toque em Comprar para fechar pelo WhatsApp.</p>
      {isLoading && (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}
      {error && <p className="mt-8 text-destructive">Não foi possível carregar os itens.</p>}
      {data && data.length === 0 && (
        <div className="mt-10 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card/50 p-10 text-center">
          <PackageOpen className="h-12 w-12 text-primary" />
          <p className="mt-4 text-lg font-semibold">Nenhum item ainda</p>
          <p className="text-sm text-muted-foreground">Novidades chegando em breve!</p>
          <Link to="/" className="mt-5 rounded-full bg-secondary px-5 py-2 text-sm font-semibold">Voltar ao início</Link>
        </div>
      )}
      {data && data.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {data.map((p) => (
            <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <div className="aspect-square bg-muted">
                {p.imageSrc ? (
                  <img src={p.imageSrc} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground text-xs">Sem foto</div>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2 p-3">
                <h2 className="line-clamp-2 font-semibold leading-tight">{p.name}</h2>
                <p className="text-lg font-bold text-primary-glow">{formatPrice(p.price)}</p>
                <a
                  href={whatsappLink(p, category)}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-primary px-3 py-2.5 text-sm font-bold text-primary-foreground shadow-glow transition active:scale-95"
                >
                  <MessageCircle className="h-4 w-4" /> Comprar
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
