import { createFileRoute } from "@tanstack/react-router";
import { ProductList } from "@/components/ProductList";

export const Route = createFileRoute("/bases")({
  head: () => ({
    meta: [
      { title: "BASES — KAYKY STORY" },
      { name: "description", content: "Bases de Steal a Brainrot à venda na KAYKY STORY." },
      { property: "og:title", content: "BASES — KAYKY STORY" },
      { property: "og:description", content: "Bases de Steal a Brainrot à venda na KAYKY STORY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ProductList category="bases" title="BASES" />,
});
