import { describe, expect, it } from "vitest";
import { paymentReceiptLink, PIX_KEY } from "@/lib/products";

describe("Pagamento via Pix", () => {
  it("usa a chave Pix informada pelo lojista", () => {
    expect(PIX_KEY).toBe("69b8c4fb-d095-405a-ae63-c0557a433cad");
  });

  it("abre o WhatsApp autorizado para envio do comprovante", () => {
    const link = paymentReceiptLink({ name: "Base de lava", price: 0.6, category: "bases" });

    expect(link.startsWith("https://wa.me/5511964286985?text=")).toBe(true);
  });

  it("inclui o nome e o valor exato do produto na mensagem pronta", () => {
    const link = paymentReceiptLink({ name: "Base de lava", price: 0.6, category: "bases" });
    const message = decodeURIComponent(link.split("?text=")[1] ?? "");

    expect(message).toContain('"Base de lava"');
    expect(message).toContain("R$\u00a00,60");
  });
});
