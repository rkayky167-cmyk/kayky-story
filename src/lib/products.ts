import { supabase } from "@/integrations/supabase/client";

export type Category = "bases" | "brainrots";
export type Product = {
  id: string;
  category: string;
  name: string;
  price: number;
  image_url: string | null;
  imageSrc: string | null;
};

export const WHATSAPP_NUMBER = "5511964286985";

export function whatsappLink(p: { name: string; price: number }, category: Category) {
  const label = category === "bases" ? "a base" : "o brainrot";
  const msg = `Olá! Quero comprar ${label} "${p.name}" por ${formatPrice(p.price)} na KAYKY STORY.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function formatPrice(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const productsKey = (c: Category) => ["products", c] as const;

export async function fetchProducts(category: Category): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id, category, name, price, image_url")
    .eq("category", category)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  const paths = rows.map((r) => r.image_url).filter((x): x is string => !!x);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("products").createSignedUrls(paths, 60 * 60 * 6);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  return rows.map((r) => ({
    ...r,
    price: Number(r.price),
    imageSrc: r.image_url ? (urls.get(r.image_url) ?? null) : null,
  }));
}
