import React, { useEffect, useState } from "react";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let supabaseInstance: SupabaseClient | null = null;

function getSupabase() {
  if (typeof window === "undefined") return null;
  if (supabaseInstance) return supabaseInstance;

  const url = import.meta.env["VITE_SUPABASE_URL"];
  const key =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    import.meta.env["VITE_SUPABASE_ANON_KEY"];

  if (!url || !key) return null;

  supabaseInstance = createClient(url, key, {
    auth: { persistSession: false },
  });

  return supabaseInstance;
}

interface Review {
  id: string;
  nome: string;
  nota: number;
  comentario: string;
  created_at: string;
}

function StarIcon({
  filled,
  className = "h-5 w-5",
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg
      className={`${className} ${
        filled
          ? "text-amber-400 fill-amber-400"
          : "text-muted-foreground/30 fill-transparent"
      } transition-colors`}
      viewBox="0 0 20 20"
      stroke="currentColor"
      strokeWidth={filled ? 0 : 1.5}
      aria-hidden="true"
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function formatDate(dateString?: string) {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("pt-BR");
}

function getInitials(name?: string) {
  if (!name) return "CL";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CL";
  return parts
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [nome, setNome] = useState("");
  const [nota, setNota] = useState(5);
  const [hoverNota, setHoverNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchReviews() {
      const client = getSupabase();
      if (!client) {
        if (active) setLoading(false);
        return;
      }

      try {
        const { data, error } = await client
          .from("reviews")
          .select("id, nome, nota, comentario, created_at")
          .eq("aprovado", true)
          .order("created_at", { ascending: false });

        if (active && !error && Array.isArray(data)) {
          setReviews(data);
        }
      } catch {
        // Ignora falhas de rede silenciosamente
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchReviews();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!nome.trim() || !comentario.trim()) {
      setFeedback({
        type: "error",
        text: "Preencha seu nome e seu comentário.",
      });
      return;
    }

    const client = getSupabase();
    if (!client) {
      setFeedback({
        type: "error",
        text: "Ligação com o banco de dados indisponível no momento.",
      });
      return;
    }

    setSubmitting(true);

    const { error } = await client.from("reviews").insert([
      {
        nome: nome.trim(),
        nota,
        comentario: comentario.trim(),
      },
    ]);

    setSubmitting(false);

    if (error) {
      setFeedback({
        type: "error",
        text: `Erro ao enviar: ${error.message}`,
      });
      return;
    }

    setNome("");
    setNota(5);
    setComentario("");
    setShowForm(false);
    setFeedback({
      type: "success",
      text: "Obrigado! Sua avaliação foi enviada e aparecerá no site após verificação.",
    });
  }

  const totalReviews = reviews.length;
  const numericAverage =
    totalReviews > 0
      ? reviews.reduce((acc, item) => acc + (Number(item.nota) || 5), 0) /
        totalReviews
      : 0;
  const averageLabel =
    totalReviews > 0 ? numericAverage.toFixed(1).replace(".", ",") : null;

  return (
    <section className="w-full py-16 px-4 sm:px-6 lg:px-8 mt-12 border-t border-border">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
            Avaliações de Clientes
          </h2>

          {totalReviews > 0 && averageLabel ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-sm sm:text-base text-muted-foreground mb-6">
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <StarIcon
                    key={i}
                    filled={i < Math.round(numericAverage)}
                  />
                ))}
              </div>
              <span className="font-semibold text-foreground">
                {averageLabel} de 5 estrelas
              </span>
              <span>
                ({totalReviews} {totalReviews === 1 ? "avaliação" : "avaliações"})
              </span>
            </div>
          ) : (
            <p className="text-sm sm:text-base text-muted-foreground mb-6">
              Comprou na KAYKY STORY? Deixe sua opinião real sobre o atendimento e a entrega.
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setShowForm(!showForm);
              setFeedback(null);
            }}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 transition-opacity"
          >
            {showForm ? "Fechar formulário" : "Avaliar minha compra"}
          </button>
        </div>

        {feedback && (
          <div
            className={`max-w-lg mx-auto mb-8 rounded-xl border p-4 text-center text-sm ${
              feedback.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                : "border-red-500/30 bg-red-500/10 text-red-400"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="max-w-lg mx-auto mb-12 rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4"
          >
            <div>
              <label className="block text-sm font-medium mb-1.5">
                Sua nota
              </label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setNota(star)}
                    onMouseEnter={() => setHoverNota(star)}
                    onMouseLeave={() => setHoverNota(0)}
                    className="p-1 focus:outline-none"
                    aria-label={`${star} estrelas`}
                  >
                    <StarIcon
                      filled={star <= (hoverNota || nota)}
                      className="h-7 w-7 cursor-pointer"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Seu nome ou nick
              </label>
              <input
                type="text"
                maxLength={60}
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Lucas M."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1.5">
                Seu comentário
              </label>
              <textarea
                rows={3}
                maxLength={300}
                required
                value={comentario}
                onChange={(e) => setComentario(e.target.value)}
                placeholder="Conte como foi sua experiência com a compra..."
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {submitting ? "Enviando..." : "Enviar avaliação"}
            </button>
          </form>
        )}

        {loading ? (
          <p className="text-center text-sm text-muted-foreground">
            Carregando avaliações...
          </p>
        ) : totalReviews === 0 ? (
          <div className="text-center rounded-2xl border border-dashed border-border py-10 px-4 max-w-xl mx-auto">
            <p className="text-sm text-muted-foreground">
              Ainda não há avaliações publicadas. Seja o primeiro comprador a avaliar!
            </p>
          </div>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
            {reviews.map((review) => {
              const formattedDate = formatDate(review.created_at);
              return (
                <div
                  key={review.id}
                  className="min-w-[85%] sm:min-w-[60%] md:min-w-0 snap-center flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-1 mb-4">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <StarIcon key={i} filled={i < (Number(review.nota) || 5)} />
                      ))}
                    </div>
                    <p className="text-sm sm:text-base text-card-foreground/90 leading-relaxed mb-6">
                      "{review.comentario}"
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-4 border-t border-border/60">
                    <div className="h-9 w-9 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center text-xs shrink-0">
                      {getInitials(review.nome)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-card-foreground">
                        {review.nome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Compra verificada{formattedDate ? ` • ${formattedDate}` : ""}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
