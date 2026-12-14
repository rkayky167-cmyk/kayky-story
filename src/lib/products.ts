import { supabase } from "@/integrations/supabase/client";

export type Category = "bases" | "brainrots";
export type Product = {
  id: string;
  category: string;
  name: string;
  price: number;
  estoque: number;
  image_url: string | null;
  imageSrc: string | null;
};

export const WHATSAPP_NUMBER = "5511964286985";
export const PIX_KEY = "69b8c4fb-d095-405a-ae63-c0557a433cad";

export function paymentReceiptLink(
  p: { name: string; price: number; category: string },
  robloxNick?: string
) {
  const label = p.category === "bases" ? "a base" : "o brainrot";
  const cleanNick = robloxNick?.trim().replace(/^@+/, "");
  const nickPart = cleanNick ? ` Meu nick no Roblox é @${cleanNick}.` : "";
  const msg = `Olá! Já paguei via Pix ${label} "${p.name}" por ${formatPrice(p.price)} na KAYKY STORY.${nickPart} Vou enviar o comprovante.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

export function formatPrice(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export const productsKey = (c: Category) => ["products", c] as const;

export async function fetchProductById(id: string): Promise<Product | null> {
  const { data, error } = await (supabase as any)
    .from("products")
    .select("id, category, name, price, estoque, image_url")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data
    ? {
        ...data,
        price: Number(data.price),
        estoque: Number(data.estoque ?? 1),
        imageSrc: null,
      }
    : null;
}

export async function fetchProducts(category: Category): Promise<Product[]> {
  const { data, error } = await (supabase as any)
    .from("products")
    .select("id, category, name, price, estoque, image_url")
    .eq("category", category)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as any[];
  const paths = rows.map((r) => r.image_url).filter((x): x is string => !!x);
  const urls = new Map<string, string>();
  if (paths.length) {
    const { data: signed } = await supabase.storage.from("products").createSignedUrls(paths, 60 * 60 * 6);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urls.set(s.path, s.signedUrl);
  }
  return rows.map((r) => ({
    ...r,
    price: Number(r.price),
    estoque: Number(r.estoque ?? 1),
    imageSrc: r.image_url ? (urls.get(r.image_url) ?? null) : null,
  }));
}
