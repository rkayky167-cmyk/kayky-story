import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import { Trash2, LogOut, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchProducts, formatPrice, productsKey, type Category } from "@/lib/products";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel — KAYKY STORY" },
      { name: "description", content: "Painel do dono da loja." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel — KAYKY STORY" },
      { property: "og:description", content: "Painel do dono da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

const inputCls = "w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-hidden focus:border-primary";
const btnCls = "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-primary px-4 py-3 font-bold text-primary-foreground shadow-glow transition active:scale-95 disabled:opacity-60";

function Admin() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(false); return; }
    supabase.from("user_roles").select("role").eq("user_id", session.user.id).eq("role", "admin")
      .then(({ data }) => setIsAdmin((data ?? []).length > 0));
  }, [session]);

  if (!ready) return null;
  if (!session) return <Login />;
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-3xl">PAINEL</h1>
        <button onClick={() => supabase.auth.signOut()} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>
      {isAdmin ? <Manager /> : <p className="mt-6 text-muted-foreground">Esta conta não é de administrador.</p>}
    </main>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"in" | "up">("in");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true);
    const { error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    setBusy(false);
    if (error) toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : error.message);
    else if (mode === "up") toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail.");
  }
  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <h1 className="font-display text-3xl text-center">PAINEL DO DONO</h1>
      <form onSubmit={submit} className="mt-8 space-y-3 rounded-3xl border border-border bg-card p-6">
        <input className={inputCls} type="email" required placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inputCls} type="password" required minLength={6} placeholder="Senha" aria-label="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className={btnCls} disabled={busy}>{mode === "in" ? "Entrar" : "Criar conta"}</button>
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm text-muted-foreground">
          {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}

function Manager() {
  const [cat, setCat] = useState<Category>("bases");
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: productsKey(cat), queryFn: () => fetchProducts(cat) });
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    const value = Number(price.replace(",", "."));
    if (!name.trim() || !Number.isFinite(value) || value < 0) { toast.error("Preencha nome e preço válidos"); return; }
    setBusy(true);
    let image_url: string | null = null;
    if (file) {
      const path = `${cat}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("products").upload(path, file);
      if (error) { setBusy(false); toast.error("Falha ao enviar a foto"); return; }
      image_url = path;
    }
    const { error } = await supabase.from("products").insert({ category: cat, name: name.trim(), price: value, image_url });
    setBusy(false);
    if (error) { toast.error("Não foi possível salvar"); return; }
    toast.success("Item adicionado!");
    setName(""); setPrice(""); setFile(null);
    (document.getElementById("photo") as HTMLInputElement | null)?.value && ((document.getElementById("photo") as HTMLInputElement).value = "");
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  async function remove(id: string, path: string | null) {
    if (!confirm("Apagar este item?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) { toast.error("Não foi possível apagar"); return; }
    if (path) await supabase.storage.from("products").remove([path]);
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-card p-1">
        {(["bases", "brainrots"] as const).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-xl py-3 font-bold transition ${cat === c ? "bg-gradient-primary text-primary-foreground shadow-glow" : "text-muted-foreground"}`}>
            {c.toUpperCase()}
          </button>
        ))}
      </div>
      <form onSubmit={add} className="mt-4 space-y-3 rounded-3xl border border-border bg-card p-5">
        <h2 className="font-semibold">Adicionar em {cat.toUpperCase()}</h2>
        <input className={inputCls} placeholder="Nome" aria-label="Nome" value={name} onChange={(e) => setName(e.target.value)} />
        <input className={inputCls} placeholder="Preço (ex.: 15,00)" aria-label="Preço" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-input px-4 py-3 text-sm text-muted-foreground">
          <Upload className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 truncate">{file ? file.name : "Escolher foto"}</span>
          <input id="photo" type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button className={btnCls} disabled={busy}>{busy ? "Salvando..." : "Adicionar"}</button>
      </form>
      <ul className="mt-6 space-y-2">
        {data?.length === 0 && <li className="text-center text-sm text-muted-foreground">Nenhum item cadastrado.</li>}
        {data?.map((p) => (
          <li key={p.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-border bg-card p-2">
            <div className="h-14 w-14 overflow-hidden rounded-xl bg-muted">
              {p.imageSrc && <img src={p.imageSrc} alt={p.name} className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{p.name}</p>
              <p className="text-sm text-primary-glow">{formatPrice(p.price)}</p>
            </div>
            <button onClick={() => remove(p.id, p.image_url)} aria-label={`Apagar ${p.name}`} className="rounded-xl p-3 text-destructive">
              <Trash2 className="h-5 w-5" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
