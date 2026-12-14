import { formatPrice, WHATSAPP_NUMBER } from "@/lib/products";

export type CartItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  imageSrc: string | null;
  qty: number;
};

export function cartTotal(items: CartItem[]) {
  return Math.round(items.reduce((s, i) => s + i.price * i.qty, 0) * 100) / 100;
}

export function cartReceiptLink(items: CartItem[], robloxNick?: string) {
  const cleanNick = robloxNick?.trim().replace(/^@+/, "");
  const nickLine = cleanNick ? `\nNick no Roblox: @${cleanNick}\n` : "\n";
  const lines = items.map(
    (i) =>
      `• ${i.qty}x ${i.name} (${i.category === "bases" ? "Base" : "Brainrot"}) — ${formatPrice(i.price)} cada = ${formatPrice(i.price * i.qty)}`
  );
  const msg = `Olá! Já paguei via Pix meu pedido na KAYKY STORY:${nickLine}\n${lines.join("\n")}\n\nTotal: ${formatPrice(cartTotal(items))}\n\nVou enviar o comprovante.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}
