import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";
import {
  Trash2, LogOut, Upload, Plus, Minus, Check, Star, Package,
  MessageSquare, ShoppingBag, Copy, CheckCircle2, DollarSign,
  Clock, TrendingUp, Pencil, X, ImagePlus, Send, MessageCircle,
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
  const verifiedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "TOKEN_REFRESHED" && s) {
        setSession(s);
        return;
      }
      setSession(s);
      if (!s) {
        verifiedUserIdRef.current = null;
        setIsAdmin(false);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (!userId) {
      verifiedUserIdRef.current = null;
      setIsAdmin(false);
      setCheckingRole(false);
      return;
    }

    if (verifiedUserIdRef.current === userId) {
      return;
    }

    setCheckingRole(true);
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .then(({ data }) => {
        const ok = (data ?? []).length > 0;
        if (ok) verifiedUserIdRef.current = userId;
        setIsAdmin(ok);
        setCheckingRole(false);
      });
  }, [userId]);

  if (!ready || checkingRole) return null;
  if (!session) return <Login />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-primary-glow">Acesso Exclusivo do Administrador</span>
          <h1 className="font-display text-3xl">PAINEL DE CONTROLE</h1>
        </div>
        <button
          onClick={() => {
            verifiedUserIdRef.current = null;
            supabase.auth.signOut();
          }}
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-semibold"
        >
          <LogOut className="h-4 w-4" /> Sair
        </button>
      </div>
      {isAdmin ? <Manager /> : (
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
    const { error } = mode === "in"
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

type AdminSection = "produtos" | "pedidos" | "chat" | "avaliacoes";

function Manager() {
  const [section, setSection] = useState<AdminSection>(() => {
    const saved = sessionStorage.getItem("ks_admin_section");
    if (saved === "produtos" || saved === "pedidos" || saved === "chat" || saved === "avaliacoes") {
      return saved;
    }
    return "produtos";
  });

  function changeSection(next: AdminSection) {
    setSection(next);
    sessionStorage.setItem("ks_admin_section", next);
  }

  const tabs = [
    { id: "produtos" as const, label: "Estoque", Icon: Package },
    { id: "pedidos" as const, label: "Pedidos", Icon: ShoppingBag },
    { id: "chat" as const, label: "Chat", Icon: MessageCircle },
    { id: "avaliacoes" as const, label: "Avaliações", Icon: MessageSquare },
  ];

  return (
    <>
      <div className="mt-6 grid grid-cols-4 gap-1 rounded-2xl border border-border bg-card p-1">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} type="button" onClick={() => changeSection(id)} className={`inline-flex items-center justify-center gap-1 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${section === id ? "bg-secondary text-foreground" : "text-muted-foreground"}`}>
            <Icon className="h-4 w-4 shrink-0" /> {label}
          </button>
        ))}
      </div>
      {section === "produtos" && <ProductsManager />}
      {section === "pedidos" && <OrdersManager />}
      {section === "chat" && <ChatManager />}
      {section === "avaliacoes" && <ReviewsManager />}
    </>
  );
}

function ProductsManager() {
  const [cat, setCat] = useState<Category>(() => {
    const saved = sessionStorage.getItem("ks_admin_cat");
    return saved === "brainrots" ? "brainrots" : "bases";
  });
  const [search, setSearch] = useState("");
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: productsKey(cat),
    queryFn: () => fetchProducts(cat),
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
  });
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [estoque, setEstoque] = useState("1");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  function changeCat(next: Category) {
    setCat(next);
    sessionStorage.setItem("ks_admin_cat", next);
  }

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
      if (error) { setBusy(false); return toast.error("Falha ao enviar a foto"); }
      image_url = path;
    }
    const { error } = await (supabase as any).from("products").insert({ category: cat, name: name.trim(), price: value, estoque: stockNum, image_url });
    setBusy(false);
    if (error) return toast.error("Não foi possível salvar");
    toast.success("Item adicionado!");
    setName(""); setPrice(""); setEstoque("1"); setFile(null);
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
          <button key={c} onClick={() => changeCat(c)} className={`rounded-xl py-3 font-bold transition ${cat === c ? "bg-gradient-primary text-primary-foreground shadow-glow" : "text-muted-foreground"}`}>{c.toUpperCase()}</button>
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
        {filtered.map((p) => <ProductRow key={p.id} category={cat} product={p} onUpdate={updateProduct} onRemove={remove} />)}
      </ul>
    </>
  );
}

function ProductRow({ category, product, onUpdate, onRemove }: {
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

  async function saveChanges() {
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
      if (error) { setSaving(false); return toast.error("Falha ao enviar a nova foto"); }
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
          <button type="button" onClick={() => setEditing((v) => !v)} title="Editar nome e foto" className={`rounded-xl p-2.5 ${editing ? "bg-primary/20 text-primary-glow" : "text-muted-foreground hover:bg-secondary"}`}>
            {editing ? <X className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}
          </button>
          <button type="button" onClick={() => onRemove(product.id, product.image_url)} className="rounded-xl p-2.5 text-destructive hover:bg-destructive/10">
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      {editing && (
        <div className="space-y-2.5 rounded-xl border border-primary/30 bg-background/60 p-3">
          <input type="text" value={nameInput} onChange={(e) => setNameInput(e.target.value)} placeholder="Nome do item" className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary" />
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-background px-3 py-2 text-xs text-muted-foreground hover:border-primary">
            <ImagePlus className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{newPhoto ? newPhoto.name : "Trocar foto (opcional)"}</span>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setNewPhoto(e.target.files?.[0] ?? null)} />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        <div className="flex items-center gap-1.5">
          <button type="button" disabled={saving || isOut} onClick={() => stepStock(-1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background disabled:opacity-40"><Minus className="h-3.5 w-3.5" /></button>
          <input type="number" min={0} value={stockInput} onChange={(e) => setStockInput(e.target.value)} className="h-8 w-14 rounded-lg border border-input bg-background px-1.5 text-center text-sm font-semibold" />
          <button type="button" disabled={saving} onClick={() => stepStock(1)} className="flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
          {!isOut && <button type="button" disabled={saving} onClick={() => onUpdate(product.id, { estoque: 0 })} className="rounded-lg border border-destructive/40 px-2 py-1 text-xs font-semibold text-destructive">Zerar</button>}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">R$</span>
          <input type="text" inputMode="decimal" value={priceInput} onChange={(e) => setPriceInput(e.target.value)} className="h-8 w-20 rounded-lg border border-input bg-background px-2 text-sm font-semibold" />
          <button type="button" disabled={saving} onClick={saveChanges} className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-50"><Check className="h-3.5 w-3.5" /> Salvar</button>
        </div>
      </div>
    </li>
  );
}

function OrdersManager() {
  const qc = useQueryClient();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"todos" | "pendente" | "entregue">("todos");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadOrders() {
    setLoading(true);
    const { data } = await (supabase as any).from("orders").select("*").order("created_at", { ascending: false });
    setOrders(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { loadOrders(); }, []);

  async function confirmDelivery(order: any) {
    setBusyId(order.id);
    for (const item of Array.isArray(order.itens) ? order.itens : []) {
      if (!item?.id) continue;
      const { data: prod } = await (supabase as any).from("products").select("estoque").eq("id", item.id).maybeSingle();
      if (prod && typeof prod.estoque === "number") {
        await (supabase as any).from("products").update({ estoque: Math.max(0, prod.estoque - Number(item.qty || 1)) }).eq("id", item.id);
      }
    }
    const { error } = await (supabase as any).from("orders").update({ status: "entregue" }).eq("id", order.id);
    setBusyId(null);
    if (error) return toast.error("Erro ao confirmar entrega");
    toast.success(`Pedido #${order.codigo} entregue!`);
    qc.invalidateQueries({ queryKey: productsKey("bases") });
    qc.invalidateQueries({ queryKey: productsKey("brainrots") });
    loadOrders();
  }

  async function deleteOrder(id: string) {
    if (!confirm("Excluir este pedido?")) return;
    await (supabase as any).from("orders").delete().eq("id", id);
    toast.success("Pedido excluído");
    loadOrders();
  }

  const delivered = orders.filter((o) => o.status === "entregue");
  const pending = orders.filter((o) => o.status === "pendente");
  const shown = orders.filter((o) => (filter === "todos" ? true : o.status === filter));

  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-400"><span>FATURADO (ENTREGUES)</span><DollarSign className="h-4 w-4" /></div>
          <p className="mt-2 text-2xl font-bold">{formatPrice(delivered.reduce((s, o) => s + Number(o.total || 0), 0))}</p>
        </div>
        <div className="rounded-2xl border border-amber-500/30 bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-400"><span>AGUARDANDO ENTREGA</span><Clock className="h-4 w-4" /></div>
          <p className="mt-2 text-2xl font-bold">{formatPrice(pending.reduce((s, o) => s + Number(o.total || 0), 0))}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-primary-glow"><span>VENDAS CONCLUÍDAS</span><TrendingUp className="h-4 w-4" /></div>
          <p className="mt-2 text-2xl font-bold">{delivered.length}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(["todos", "pendente", "entregue"] as const).map((tab) => (
            <button key={tab} type="button" onClick={() => setFilter(tab)} className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${filter === tab ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}>{tab}</button>
          ))}
        </div>
        <button type="button" onClick={loadOrders} className="text-xs font-semibold text-primary-glow hover:underline">Atualizar</button>
      </div>

      {loading ? <p className="py-8 text-center text-sm text-muted-foreground">Carregando...</p> : shown.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhum pedido.</p> : (
        <div className="space-y-3">
          {shown.map((o) => {
            const done = o.status === "entregue";
            return (
              <div key={o.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-primary-glow">#{o.codigo}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${done ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{done ? "Entregue" : "Pendente"}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-sm">
                  <span>Roblox: <strong>@{o.roblox_nick}</strong></span>
                  <button type="button" onClick={() => navigator.clipboard.writeText(o.roblox_nick).then(() => toast.success(`@${o.roblox_nick} copiado!`))} className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold"><Copy className="h-3.5 w-3.5" /> Copiar</button>
                </div>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {(o.itens ?? []).map((it: any, idx: number) => (
                    <li key={idx} className="flex justify-between">
                      <span><strong className="text-foreground">{it.qty}x</strong> {it.name}</span>
                      <span>{formatPrice(Number(it.price) * Number(it.qty || 1))}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center justify-between border-t border-border/60 pt-2.5">
                  <span className="text-base font-bold text-primary-glow">{formatPrice(Number(o.total))}</span>
                  <div className="flex items-center gap-2">
                    {!done && <button type="button" disabled={busyId === o.id} onClick={() => confirmDelivery(o)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"><CheckCircle2 className="h-3.5 w-3.5" /> Confirmar Entrega</button>}
                    <button type="button" onClick={() => deleteOrder(o.id)} className="rounded-xl border border-destructive/40 px-2.5 py-1.5 text-xs text-destructive"><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ChatManager() {
  const [allMsgs, setAllMsgs] = useState<any[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);

  async function loadChats() {
    const { data } = await (supabase as any).from("chat_messages").select("*").order("created_at", { ascending: true });
    if (Array.isArray(data)) {
      setAllMsgs(data);
      if (!selectedSession && data.length > 0) {
        setSelectedSession(data[data.length - 1].session_id);
      }
    }
  }

  useEffect(() => {
    loadChats();
    const timer = setInterval(() => {
      if (document.hidden) return;
      loadChats();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const sessionsMap = new Map<string, { session_id: string; roblox_nick: string; lastMsg: string; lastAt: string }>();
  for (const m of allMsgs) {
    sessionsMap.set(m.session_id, {
      session_id: m.session_id,
      roblox_nick: m.roblox_nick,
      lastMsg: m.message,
      lastAt: m.created_at,
    });
  }
  const conversations = Array.from(sessionsMap.values()).reverse();
  const activeConvo = conversations.find((c) => c.session_id === selectedSession) ?? conversations[0];
  const thread = activeConvo ? allMsgs.filter((m) => m.session_id === activeConvo.session_id) : [];

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!activeConvo || !reply.trim()) return;
    setSending(true);
    const { error } = await (supabase as any).from("chat_messages").insert({
      session_id: activeConvo.session_id,
      roblox_nick: activeConvo.roblox_nick,
      sender: "admin",
      message: reply.trim(),
    });
    setSending(false);
    if (error) return toast.error("Erro ao enviar resposta");
    setReply("");
    loadChats();
  }

  async function deleteThread(sessionId: string) {
    if (!confirm("Apagar esta conversa?")) return;
    await (supabase as any).from("chat_messages").delete().eq("session_id", sessionId);
    toast.success("Conversa excluída");
    setSelectedSession(null);
    loadChats();
  }

  return (
    <div className="mt-6 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-muted-foreground">Conversas ativas ({conversations.length})</p>
        <button type="button" onClick={loadChats} className="text-xs font-semibold text-primary-glow hover:underline">Atualizar</button>
      </div>

      {conversations.length === 0 ? (
        <p className="rounded-2xl border border-border bg-card py-10 text-center text-sm text-muted-foreground">
          Nenhuma mensagem de clientes ainda.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
          <div className="space-y-1.5">
            {conversations.map((c) => (
              <button
                key={c.session_id}
                type="button"
                onClick={() => setSelectedSession(c.session_id)}
                className={`w-full rounded-2xl border p-3 text-left transition ${
                  activeConvo?.session_id === c.session_id
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card hover:bg-secondary/50"
                }`}
              >
                <p className="truncate text-sm font-bold">@{c.roblox_nick}</p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.lastMsg}</p>
              </button>
            ))}
          </div>

          {activeConvo && (
            <div className="flex h-[26rem] flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border bg-background/60 px-4 py-2.5">
                <span className="text-sm font-bold text-primary-glow">@{activeConvo.roblox_nick}</span>
                <button type="button" onClick={() => deleteThread(activeConvo.session_id)} className="text-xs text-destructive hover:underline">
                  Apagar conversa
                </button>
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4 text-sm">
                {thread.map((m) => {
                  const isAdminMsg = m.sender === "admin";
                  return (
                    <div key={m.id} className={`flex flex-col ${isAdminMsg ? "items-end" : "items-start"}`}>
                      <div className={`max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 ${isAdminMsg ? "bg-primary text-primary-foreground" : "border border-border bg-background"}`}>
                        {m.message}
                      </div>
                      <span className="mt-0.5 text-[10px] text-muted-foreground">
                        {isAdminMsg ? "Você" : `@${m.roblox_nick}`} · {new Date(m.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={sendReply} className="flex gap-2 border-t border-border bg-background/60 p-3">
                <input
                  type="text"
                  placeholder="Responder cliente..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  className="flex-1 rounded-xl border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
                />
                <button type="submit" disabled={sending || !reply.trim()} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50">
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ReviewsManager() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadReviews() {
    setLoading(true);
    const { data } = await (supabase as any).from("reviews").select("*").order("created_at", { ascending: false });
    setReviews(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  useEffect(() => { loadReviews(); }, []);

  async function approve(id: string) {
    await (supabase as any).from("reviews").update({ aprovado: true }).eq("id", id);
    toast.success("Avaliação aprovada!");
    loadReviews();
  }

  async function remove(id: string) {
    if (!confirm("Excluir esta avaliação?")) return;
    await (supabase as any).from("reviews").delete().eq("id", id);
    toast.success("Avaliação excluída");
    loadReviews();
  }

  if (loading) return <p className="mt-8 text-center text-sm text-muted-foreground">Carregando...</p>;

  return (
    <div className="mt-6 space-y-3">
      {reviews.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma avaliação.</p> : reviews.map((r) => (
        <div key={r.id} className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-semibold">{r.nome}</span>
              <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-400"><Star className="h-3.5 w-3.5 fill-amber-400" /> {r.nota}</span>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.aprovado ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>{r.aprovado ? "Publicada" : "Pendente"}</span>
          </div>
          <p className="text-sm text-muted-foreground">"{r.comentario}"</p>
          <div className="flex justify-end gap-2 pt-2">
            {!r.aprovado && <button type="button" onClick={() => approve(r.id)} className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"><Check className="h-3.5 w-3.5" /> Aprovar</button>}
            <button type="button" onClick={() => remove(r.id)} className="inline-flex items-center gap-1 rounded-xl border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive"><Trash2 className="h-3.5 w-3.5" /> Excluir</button>
          </div>
        </div>
      ))}
    </div>
  );
}
// FIM DO ADMIN
