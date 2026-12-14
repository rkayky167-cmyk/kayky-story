import { createFileRoute, Link } from "@tanstack/react-router";
import { Castle, Sparkles, ArrowRight } from "lucide-react";
import { CustomerReviews } from "../components/CustomerReviews";
import { OrderTracker } from "../components/OrderTracker";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KAYKY STORY — Itens de Steal a Brainrot" },
      { name: "description", content: "Compre bases e brainrots de Steal a Brainrot com entrega rápida pelo WhatsApp." },
      { property: "og:title", content: "KAYKY STORY — Itens de Steal a Brainrot" },
      { property: "og:description", content: "Compre bases e brainrots de Steal a Brainrot pelo WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const cards = [
    { to: "/bases" as const, title: "BASES", desc: "Bases prontas para dominar o servidor.", Icon: Castle },
    { to: "/brainrots" as const, title: "BRAINROTS", desc: "Os brainrots mais raros e desejados.", Icon: Sparkles },
  ];
  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:py-20">
      <section className="text-center">
        <span className="inline-block rounded-full border border-border bg-card/60 px-4 py-1 text-xs font-semibold tracking-widest text-primary-glow">
          STEAL A BRAINROT
        </span>
        <h1 className="mt-5 font-display text-5xl leading-none sm:text-7xl">
          KAYKY <span className="bg-gradient-primary bg-clip-text text-transparent">STORY</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-muted-foreground">
          Escolha sua categoria e feche a compra direto pelo WhatsApp.
        </p>
      </section>
      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        {cards.map(({ to, title, desc, Icon }) => (
          <Link
            key={to}
            to={to}
            className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 transition hover:border-primary hover:shadow-glow active:scale-[0.98] sm:p-8"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
              <Icon className="h-7 w-7 text-primary-foreground" />
            </div>
            <h2 className="mt-6 font-display text-3xl">{title}</h2>
            <p className="mt-1 text-muted-foreground">{desc}</p>
            <span className="mt-6 inline-flex items-center gap-2 font-semibold text-primary-glow">
              Ver itens <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </section>
      <OrderTracker />
      <CustomerReviews />
    </main>
  );
}
