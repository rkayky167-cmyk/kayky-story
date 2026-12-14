import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  Trash2,
  LogOut,
  Upload,
  Plus,
  Minus,
  Check,
  Star,
  Package,
  MessageSquare,
  ShoppingBag,
  Copy,
  CheckCircle2,
  DollarSign,
  Clock,
  TrendingUp,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchProducts,
  formatPrice,
  productsKey,
  type Category,
  type Product,
} from "@/lib/products";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Exclusivo — KAYKY STORY" },
      { name: "description", content: "Área restrita ao administrador da loja." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Painel Exclusivo — KAYKY STORY" },
      { property: "og:description", content: "Área restrita ao administrador da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

const inputCls =
  "w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-hidden focus:border-primary";
const btnCls =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 font-bold text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-60";

function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setIsAdmin(false);
      return;
    }
    setCheckingRole(true);
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .eq("role", "admin")
      .then(({ data }) => {
        setIsAdmin((data ?? []).length > 0);
        setCheckingRole(false);
      });
  }, [session]);

  if (!ready || checkingRole) return null;
  if (!session) return <Login />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-glow">
            Acesso Exclusivo do Administrador
          </span>
          <h1 className="font-display text-3xl">PAINEL DE CONTROLE</h1>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold"
        >
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>

      {isAdmin ? (
        <Manager />
      ) : (
        <div className="mt-8 rounded-3xl border border-destructive/40 bg-card p-6 text-center">
          <p className="font-semibold text-destructive">Acesso Restrito</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Esta conta não possui permissão de administrador.
          </p>
        </div>
      )}
    </main>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } =
      mode === "in"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: `${window.location.origin}/admin` },
          });
    setBusy(false);
    if (error)
      toast.error(
        error.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos"
          : error.message
      );
    else if (mode === "up")
      toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail.");
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <p className="text-center text-xs font-semibold uppercase tracking-widest text-primary-glow">
        Área Restrita
      </p>
      <h1 className="mt-1 font-display text-3xl text-center">PAINEL DO ADMIN</h1>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Exclusivo para o administrador da KAYKY STORY.
      </p>
      <form
        onSubmit={submit}
        className="mt-6 space-y-3 rounded-3xl border border-border bg-card p-6"
      >
        <input
          className={inputCls}
          type="email"
          required
          placeholder="E-mail do administrador"
          aria-label="E-mail"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className={inputCls}
          type="password"
          required
          minLength={6}
          placeholder="Senha"
          aria-label="Senha"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button className={btnCls} disabled={busy}>
          {mode === "in" ? "Entrar no Painel" : "Criar conta"}
        </button>
        <button
          type="button"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
          className="w-full text-sm text-muted-foreground"
        >
          {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}

function Manager() {
  const [section, setSection] = useState<"produtos" | "pedidos" | "avaliacoes">("produtos");

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-card p-1">
        <button
          type="button"
          onClick={() => setSection("produtos")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
            section === "produtos"
              ? "bg-secondary text-foreground"
              : "text-muted-foreground"
          }`}
        >
          <Package className="h-4 w-4 shrink-0" /> Estoque
        </button>
        <button
          type="button"
          onClick={() => setSection("pedidos")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
            section === "pedidos"
              ? "bg-secondary text-foreground"
              : "text-muted-foreground"
          }`}
