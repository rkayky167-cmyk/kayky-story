import { createFileRoute } from "@tanstack/react-router";
import { ProductList } from "@/components/ProductList";

export const Route = createFileRoute("/brainrots")({
  head: () => ({
    meta: [
      { title: "BRAINROTS — KAYKY STORY" },
      { name: "description", content: "Brainrots de Steal a Brainrot à venda na KAYKY STORY." },
      { property: "og:title", content: "BRAINROTS — KAYKY STORY" },
      { property: "og:description", content: "Brainrots de Steal a Brainrot à venda na KAYKY STORY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ProductList category="brainrots" title="BRAINROTS" />,
});
