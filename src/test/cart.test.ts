import { describe, expect, it } from "vitest";
import { cartReceiptLink, cartTotal, type CartItem } from "@/lib/cart-message";

const items: CartItem[] = [
  { id: "1", name: "Base de lava", category: "bases", price: 0.6, imageSrc: null, qty: 3 },
  { id: "2", name: "Tralalero", category: "brainrots", price: 2.5, imageSrc: null, qty: 1 },
];

describe("Carrinho", () => {
  it("soma o total com as quantidades", () => {
    expect(cartTotal(items)).toBe(4.3);
  });
  it("mensagem do WhatsApp lista itens, quantidade, unitário e total", () => {
    const link = cartReceiptLink(items);
    expect(link.startsWith("https://wa.me/5511964286985?text=")).toBe(true);
    const msg = decodeURIComponent(link.split("?text=")[1] ?? "");
    expect(msg).toContain("3x Base de lava");
    expect(msg).toContain("R$\u00a00,60 cada");
    expect(msg).toContain("Total: R$\u00a04,30");
  });
});
