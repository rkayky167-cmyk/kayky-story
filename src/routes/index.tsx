import { useEffect } from "react";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { Castle, Sparkles, ArrowRight, Zap, ShieldCheck, MessageSquareText } from "lucide-react";
import { CustomerReviews } from "../components/CustomerReviews";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KAYKY STORY — Itens de Steal a Brainrot" },
      { name: "description", content: "Compre bases e brainrots de Steal a Brainrot com entrega rápida pelo Chat do Site ou WhatsApp." },
      { property: "og:title", content: "KAYKY STORY — Itens de Steal a Brainrot" },
      { property: "og:description", content: "Compre bases e brainrots de Steal a Brainrot pelo Chat do Site ou WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === "avaliacoes" || hash === "#avaliacoes") {
      const timer = setTimeout(() => {
        document.getElementById("avaliacoes")?.scrollIntoView({ behavior: "smooth" });
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [hash]);

  const cards = [
    { to: "/bases" as const, title: "BASES", desc: "Bases prontas para dominar o servidor.", Icon: Castle },
    { to: "/brainrots" as const, title: "BRAINROTS", desc: "Os brainrots mais raros e desejados.", Icon: Sparkles },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
      <section className="text-center">
        <span className="inline-block rounded-full border border-border bg-card/60 px-4 py-1 text-xs font-semibold tracking-widest text-primary-glow">
          STEAL A BRAINROT
        </span>
        <h1 className="mt-4 font-display text-5xl leading-none sm:text-7xl">
          KAYKY <span className="bg-gradient-primary bg-clip-text text-transparent">STORY</span>
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm text-muted-foreground sm:text-base">
          Escolha sua categoria e finalize a compra pelo Chat do Site ou WhatsApp.
        </p>

        <div className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-primary-glow" /> Entrega Rápida
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Pagamento via Pix
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/70 px-3 py-1.5">
            <MessageSquareText className="h-3.5 w-3.5 text-primary-glow" /> Chat Direto no Site
          </span>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2">
        {cards.map(({ to, title, desc, Icon }) => (
          <Link
            key={to}
            to={to}
            className="group relative overflow-hidden rounded-3xl border border-border bg-card p-6 transition hover:border-primary hover:shadow-glow active:scale-[0.98] sm:p-8"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow sm:h-14 sm:w-14">
              <Icon className="h-6 w-6 text-primary-foreground sm:h-7 sm:w-7" />
            </div>
            <h2 className="mt-5 font-display text-2xl sm:text-3xl">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">{desc}</p>
            <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-glow sm:text-base">
              Ver itens <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </section>

      <div id="avaliacoes" className="scroll-mt-24">
        <CustomerReviews />
      </div>
    </main>
  );
}
// FIM DO INDEX
