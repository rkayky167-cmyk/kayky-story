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
  Pencil,
  X,
  ImagePlus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchProducts, formatPrice, productsKey, type Category, type Product } from "@/lib/products";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Exclusivo — KAYKY STORY" },
      { name: "description", content: "Área restrita ao administrador da loja." },
      { name: "robots", content: "noindex, nofollow" },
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
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-glow">Acesso Exclusivo</span>
          <h1 className="font-display text-3xl">PAINEL DE CONTROLE</h1>
        </div>
        <button onClick={() => supabase.auth.signOut()} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold">
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>
      {isAdmin ? (
        <Manager />
      ) : (
        <div className="mt-8 rounded-3xl border border-destructive/40 bg-card p-6 text-center">
          <p className="font-semibold text-destructive">Acesso Restrito</p>
          <p className="mt-1 text-sm text-muted-foreground">Esta conta não possui permissão de administrador.</p>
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
        : await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    setBusy(false);
    if (error) toast.error(error.message === "Invalid login credentials" ? "E-mail ou senha incorretos" : error.message);
    else if (mode === "up") toast.success("Conta criada! Confirme pelo link enviado ao seu e-mail.");
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <p className="text-center text-xs font-semibold uppercase tracking-widest text-primary-glow">Área Restrita</p>
      <h1 className="mt-1 font-display text-3xl text-center">PAINEL DO ADMIN</h1>
      <form onSubmit={submit} className="mt-6 space-y-3 rounded-3xl border border-border bg-card p-6">
        <input className={inputCls} type="email" required placeholder="E-mail do administrador" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={inputCls} type="password" required minLength={6} placeholder="Senha" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button className={btnCls} disabled={busy}>{mode === "in" ? "Entrar no Painel" : "Criar conta"}</button>
        <button type="button" onClick={() => setMode(mode === "in" ? "up" : "in")} className="w-full text-sm text-muted-foreground">
          {mode === "in" ? "Primeiro acesso? Criar conta" : "Já tenho conta"}
        </button>
      </form>
    </main>
  );
}

function Manager() {
  const [section, setSection] = useState<"produtos" | "pedidos" | "avaliacoes">("produtos");
  const tabs = [
    { id: "produtos" as const, label: "Estoque", Icon: Package },
    { id: "pedidos" as const, label: "Pedidos", Icon: ShoppingBag },
    { id: "avaliacoes" as const, label: "Avaliações", Icon: MessageSquare },
  ];

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-2xl border border-border bg-card p-1">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSection(id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
              section === id ? "bg-secondary text-foreground" : "text-muted-foreground"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" /> {label}
          </button>
        ))}
      </div>
      {section === "produtos" && <ProductsManager />}
      {section === "pedidos" && <OrdersManager />}
      {section === "avaliacoes" && <ReviewsManager />}
    </>
  );
}

function ProductsManager() {
  const [cat, setCat] = useState<Category>("bases");
  const [search, setSearch] = useState("");
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: productsKey(cat), queryFn: () => fetchProducts(cat) });

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [estoque, setEstoque] = useState("1");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    const value = Number(price.replace(",", "."));
    const stockNum = Math.max(0, Math.floor(Number(estoque) || 0));
    if (!name.trim() || !Number.isFinite(value) || value < 0) return toast.error("Preencha nome e preço válidos");

    setBusy(true);
    let image_url: string | null = null;
    if (file) {
      const path = `${cat}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("products").upload(path, file);
      if (error) {
        setBusy(false);
        return toast.error("Falha ao enviar a foto");
      }
      image_url = path;
    }

    const { error } = await (supabase as any).from("products").insert({ category: cat, name: name.trim(), price: value, estoque: stockNum, image_url });
    setBusy(false);
    if (error) return toast.error("Não foi possível salvar");

    toast.success("Item adicionado!");
    setName("");
    setPrice("");
    setEstoque("1");
    setFile(null);
    const el = document.getElementById("photo") as HTMLInputElement | null;
    if (el) el.value = "";
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  async function updateProduct(id: string, updates: { name?: string; price?: number; estoque?: number; image_url?: string | null }) {
    const { error } = await (supabase as any).from("products").update(updates).eq("id", id);
    if (error) return toast.error("Erro ao atualizar produto");
    toast.success("Produto atualizado!");
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  async function remove(id: string, path: string | null) {
    if (!confirm("Apagar este item?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) return toast.error("Não foi possível apagar");
    if (path) await supabase.storage.from("products").remove([path]);
    toast.success("Item removido");
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  const filtered = (data ?? []).filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-card p-1">
        {(["bases", "brainrots"] as const).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-xl py-3 font-bold transition ${cat === c ? "bg-gradient-primary text-primary-foreground shadow-glow" : "text-muted-foreground"}`}>
            {c.toUpperCase()}
          </button>
        ))}
      </div>

      <form onSubmit={add} className="mt-4 space-y-3 rounded-3xl border border-border bg-card p-5">
        <h2 className="font-semibold">Adicionar em {cat.toUpperCase()}</h2>
        <input className={inputCls} placeholder="Nome do item" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <input className={inputCls} placeholder="Preço (ex.: 15,00)" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          <input className={inputCls} type="number" min={0} step={1} placeholder="Qtd. estoque" value={estoque} onChange={(e) => setEstoque(e.target.value)} />
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-input px-4 py-3 text-sm text-muted-foreground">
          <Upload className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 truncate">{file ? file.name : "Escolher foto"}</span>
          <input id="photo" type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <button className={btnCls} disabled={busy}>{busy ? "Salvando..." : "Adicionar produto"}</button>
      </form>

      <div className="mt-6">
        <input className={inputCls} placeholder={`Buscar em ${cat}...`} value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <ul className="mt-4 space-y-3">
        {filtered.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">Nenhum item encontrado.</li>}
        {filtered.map((p) => (
          <ProductRow key={p.id} category={cat} product={p} onUpdate={updateProduct} onRemove={remove} />
        ))}
      </ul>
    </>
  );
}

function ProductRow({
  category,
  product,
  onUpdate,
  onRemove,
}: {
  category: Category;
  product: Product;
  onUpdate: (id: string, updates: { name?: string; price?: number; estoque?: number; image_url?: string | null }) => Promise<unknown>;
  onRemove: (id: string, path: string | null) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(product.name);
  const [newPhoto, setNewPhoto] = useState<File | null>(null);
  const [priceInput, setPriceInput] = useState(product.price.toFixed(2).replace(".", ","));
  const [stockInput, setStockInput] = useState(String(product.estoque));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameInput(product.name);
    setPriceInput(product.price.toFixed(2).replace(".", ","));
    setStockInput(String(product.estoque));
    setNewPhoto(null);
  }, [product]);

  async function saveAll() {
    const cleanName = nameInput.trim();
    const parsedPrice = Number(priceInput.replace(",", "."));
    const parsedStock = Math.max(0, Math.floor(Number(stockInput) || 0));
    if (!cleanName) return toast.error("O nome não pode ficar vazio");
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) return toast.error("Preço inválido");

    setSaving(true);
    let nextImage = product.image_url;
    if (newPhoto) {
      const path = `${category}/${crypto.randomUUID()}-${newPhoto.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("products").upload(path, newPhoto);
      if (error) {
        setSaving(false);
        return toast.error("Falha ao enviar a nova foto");
      }
      if (product.image_url) await supabase.storage.from("products").remove([product.image_url]);
      nextImage = path;
    }

    await onUpdate(product.id, { name: cleanName, price: parsedPrice, estoque: parsedStock, image_url: nextImage });
    setNewPhoto(null);
    setEditing(false);
    setSaving(false);
  }

  async function stepStock(delta: number) {
    setSaving(true);
    await onUpdate(product.id, { estoque: Math.max(0, product.estoque + delta) });
    setSaving(false);
  }

  const isOut = product.estoque <= 0;

  return (
    <li className="space-y-3 rounded-2xl border border-border bg-card p-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <div className="h-14 w-14 overflow-hidden rounded-xl bg-muted">
          {product.imageSrc && <img src={product.imageSrc} alt={product.name} className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{product.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-primary-glow">{formatPrice(product.price)}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isOut ? "bg-destructive/15 text-destructive" : "bg-emerald-500/15 text-emerald-400"}`}>
              {isOut ? "Esgotado (0)" : `${product.estoque} em estoque`}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => setEditing((v
