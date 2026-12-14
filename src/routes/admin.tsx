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
        >
          <ShoppingBag className="h-4 w-4 shrink-0" /> Pedidos
        </button>
        <button
          type="button"
          onClick={() => setSection("avaliacoes")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs sm:text-sm font-bold transition ${
            section === "avaliacoes"
              ? "bg-secondary text-foreground"
              : "text-muted-foreground"
          }`}
        >
          <MessageSquare className="h-4 w-4 shrink-0" /> Avaliações
        </button>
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
  const { data } = useQuery({
    queryKey: productsKey(cat),
    queryFn: () => fetchProducts(cat),
  });

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [estoque, setEstoque] = useState("1");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function add(e: FormEvent) {
    e.preventDefault();
    const value = Number(price.replace(",", "."));
    const stockNum = Math.max(0, Math.floor(Number(estoque) || 0));

    if (!name.trim() || !Number.isFinite(value) || value < 0) {
      toast.error("Preencha nome e preço válidos");
      return;
    }

    setBusy(true);
    let image_url: string | null = null;

    if (file) {
      const path = `${cat}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
      const { error } = await supabase.storage.from("products").upload(path, file);
      if (error) {
        setBusy(false);
        toast.error("Falha ao enviar a foto");
        return;
      }
      image_url = path;
    }

    const { error } = await (supabase as any).from("products").insert({
      category: cat,
      name: name.trim(),
      price: value,
      estoque: stockNum,
      image_url,
    });

    setBusy(false);
    if (error) {
      toast.error("Não foi possível salvar");
      return;
    }

    toast.success("Item adicionado!");
    setName("");
    setPrice("");
    setEstoque("1");
    setFile(null);
    const photoInput = document.getElementById("photo") as HTMLInputElement | null;
    if (photoInput) photoInput.value = "";
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  async function updateProduct(
    id: string,
    updates: { name?: string; price?: number; estoque?: number; image_url?: string | null }
  ) {
    const { error } = await (supabase as any)
      .from("products")
      .update(updates)
      .eq("id", id);

    if (error) {
      toast.error("Erro ao atualizar produto");
      return;
    }
    toast.success("Produto atualizado!");
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  async function remove(id: string, path: string | null) {
    if (!confirm("Apagar este item?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível apagar");
      return;
    }
    if (path) await supabase.storage.from("products").remove([path]);
    toast.success("Item removido");
    qc.invalidateQueries({ queryKey: productsKey(cat) });
  }

  const filtered = (data ?? []).filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-card p-1">
        {(["bases", "brainrots"] as const).map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-xl py-3 font-bold transition ${
              cat === c
                ? "bg-gradient-primary text-primary-foreground shadow-glow"
                : "text-muted-foreground"
            }`}
          >
            {c.toUpperCase()}
          </button>
        ))}
      </div>

      <form
        onSubmit={add}
        className="mt-4 space-y-3 rounded-3xl border border-border bg-card p-5"
      >
        <h2 className="font-semibold">Adicionar em {cat.toUpperCase()}</h2>
        <input
          className={inputCls}
          placeholder="Nome do item"
          aria-label="Nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <input
            className={inputCls}
            placeholder="Preço (ex.: 15,00)"
            aria-label="Preço"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <div>
            <input
              className={inputCls}
              type="number"
              min={0}
              step={1}
              placeholder="Qtd. estoque"
              aria-label="Quantidade em estoque"
              value={estoque}
              onChange={(e) => setEstoque(e.target.value)}
            />
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-input px-4 py-3 text-sm text-muted-foreground">
          <Upload className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 truncate">{file ? file.name : "Escolher foto"}</span>
          <input
            id="photo"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        <button className={btnCls} disabled={busy}>
          {busy ? "Salvando..." : "Adicionar produto"}
        </button>
      </form>

      <div className="mt-6">
        <input
          className={inputCls}
          placeholder={`Buscar em ${cat}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <ul className="mt-4 space-y-3">
        {filtered.length === 0 && (
          <li className="text-center text-sm text-muted-foreground py-6">
            Nenhum item encontrado.
          </li>
        )}
        {filtered.map((p) => (
          <ProductAdminRow
            key={p.id}
            category={cat}
            product={p}
            onUpdate={updateProduct}
            onRemove={remove}
          />
        ))}
      </ul>
    </>
  );
}

function ProductAdminRow({
  category,
  product,
  onUpdate,
  onRemove,
}: {
  category: Category;
  product: Product;
  onUpdate: (
    id: string,
    updates: { name?: string; price?: number; estoque?: number; image_url?: string | null }
  ) => Promise<void>;
  onRemove: (id: string, path: string | null) => Promise<void>;
}) {
  const [editingDetails, setEditingDetails] = useState(false);
  const [nameInput, setNameInput] = useState(product.name);
  const [newPhotoFile, setNewPhotoFile] = useState<File | null>(null);
  const [priceInput, setPriceInput] = useState(
    String(product.price.toFixed(2)).replace(".", ",")
  );
  const [stockInput, setStockInput] = useState(String(product.estoque));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNameInput(product.name);
    setPriceInput(String(product.price.toFixed(2)).replace(".", ","));
    setStockInput(String(product.estoque));
    setNewPhotoFile(null);
  }, [product.name, product.price, product.estoque, product.image_url]);

  async function handleSaveAll() {
    const cleanName = nameInput.trim();
    const parsedPrice = Number(priceInput.replace(",", "."));
    const parsedStock = Math.max(0, Math.floor(Number(stockInput) || 0));

    if (!cleanName) {
      toast.error("O nome não pode ficar vazio");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      toast.error("Preço inválido");
      return;
    }

    setSaving(true);
    let nextImageUrl = product.image_url;

    if (newPhotoFile) {
      const path = `${category}/${crypto.randomUUID()}-${newPhotoFile.name.replace(/[^\w.-]/g, "_")}`;
      const { error: uploadError } = await supabase.storage
        .from("products")
        .upload(path, newPhotoFile);

      if (uploadError) {
        setSaving(false);
        toast.error("Falha ao enviar a nova foto");
        return;
      }

      if (product.image_url) {
        await supabase.storage.from("products").remove([product.image_url]);
      }
      nextImageUrl = path;
    }

    await onUpdate(product.id, {
      name: cleanName,
      price: parsedPrice,
      estoque: parsedStock,
      image_url: nextImageUrl,
    });

    setNewPhotoFile(null);
    setEditingDetails(false);
    setSaving(false);
  }

  async function changeStockBy(delta: number) {
    const next = Math.max(0, product.estoque + delta);
    setSaving(true);
    await onUpdate(product.id, { estoque: next });
    setSaving(false);
  }

  const isOut = product.estoque <= 0;
  const isLow = product.estoque === 1;

  return (
    <li className="rounded-2xl border border-border bg-card p-3 space-y-3">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <div className="h-14 w-14 overflow-hidden rounded-xl bg-muted">
          {product.imageSrc && (
            <img
              src={product.imageSrc}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-semibold">{product.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-primary-glow">
              {formatPrice(product.price)}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isOut
                  ? "bg-destructive/15 text-destructive"
                  : isLow
                  ? "bg-amber-500/15 text-amber-400"
                  : "bg-emerald-500/15 text-emerald-400"
              }`}
            >
              {isOut
                ? "Esgotado (0)"
                : isLow
                ? "Última unidade (1)"
                : `${product.estoque} em estoque`}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setEditingDetails((v) => !v)}
            aria-label={`Editar nome e foto de ${product.name}`}
            title="Editar nome e foto"
            className={`rounded-xl p-2.5 transition ${
              editingDetails
                ? "bg-primary/20 text-primary-glow"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            {editingDetails ? <X className="h-5 w-5" /> : <Pencil className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => onRemove(product.id, product.image_url)}
            aria-label={`Apagar ${product.name}`}
            className="rounded-xl p-2.5 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      {editingDetails && (
        <div className="space-y-2.5 rounded-xl border border-primary/30 bg-background/60 p-3">
          <div>
            <label className="text-xs font-semibold text-muted-foreground">
              Editar nome do item
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground">
              Trocar foto (opcional)
            </label>
            <label className="mt-1 flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed border-input bg-background px-3 py-2 text-xs text-muted-foreground hover:border-primary">
              <ImagePlus className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">
                {newPhotoFile ? newPhotoFile.name : "Selecionar nova imagem"}
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setNewPhotoFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground mr-1">Estoque:</span>
          <button
            type="button"
            disabled={saving || product.estoque <= 0}
            onClick={() => changeStockBy(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background hover:bg-secondary disabled:opacity-40"
            title="Diminuir 1"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <input
            type="number"
            min={0}
            value={stockInput}
            onChange={(e) => setStockInput(e.target.value)}
            aria-label="Quantidade"
            className="h-8 w-16 rounded-lg border border-input bg-background px-2 text-center text-sm font-semibold"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => changeStockBy(1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-input bg-background hover:bg-secondary disabled:opacity-40"
            title="Aumentar 1"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          {!isOut && (
            <button
              type="button"
              disabled={saving}
              onClick={() => onUpdate(product.id, { estoque: 0 })}
              className="ml-1 rounded-lg border border-destructive/40 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
            >
              Zerar
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">R$</span>
          <input
            type="text"
            inputMode="decimal"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            aria-label="Editar preço"
            className="h-8 w-20 rounded-lg border border-input bg-background px-2 text-sm font-semibold"
          />
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveAll}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            <Check className="h-3.5 w-3.5" /> {saving ? "..." : "Salvar"}
          </button>
        </div>
      </div>
    </li>
  );
}

interface OrderLineItem {
  id: string;
  name: string;
  category: string;
  price: number;
  qty: number;
}

interface OrderRecord {
  id: string;
  codigo: string;
  roblox_nick: string;
  itens: OrderLineItem[];
  total: number;
  status: "pendente" | "entregue" | string;
  created_at: string;
}

function OrdersManager() {
  const qc = useQueryClient();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"todos" | "pendente" | "entregue">("todos");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadOrders() {
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from("orders")
      .select("id, codigo, roblox_nick, itens, total, status, created_at")
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(data)) {
      setOrders(data);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function confirmDelivery(order: OrderRecord) {
    setBusyId(order.id);

    const itemsList = Array.isArray(order.itens) ? order.itens : [];
    for (const item of itemsList) {
      if (!item?.id) continue;
      const { data: prod } = await (supabase as any)
        .from("products")
        .select("estoque")
        .eq("id", item.id)
        .maybeSingle();

      if (prod && typeof prod.estoque === "number") {
        const nextStock = Math.max(0, prod.estoque - Number(item.qty || 1));
        await (supabase as any)
          .from("products")
          .update({ estoque: nextStock })
          .eq("id", item.id);
      }
    }

    const { error } = await (supabase as any)
      .from("orders")
      .update({ status: "entregue" })
      .eq("id", order.id);

    setBusyId(null);

    if (error) {
      toast.error("Erro ao confirmar entrega");
      return;
    }

    toast.success(`Pedido #${order.codigo} entregue e estoque descontado!`);
    qc.invalidateQueries({ queryKey: productsKey("bases") });
    qc.invalidateQueries({ queryKey: productsKey("brainrots") });
    loadOrders();
  }

  async function deleteOrder(id: string) {
    if (!confirm("Excluir este pedido do histórico?")) return;
    const { error } = await (supabase as any).from("orders").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao excluir pedido");
      return;
    }
    toast.success("Pedido excluído");
    loadOrders();
  }

  function copyNick(nick: string) {
    navigator.clipboard.writeText(nick).then(
      () => toast.success(`Nick @${nick} copiado!`),
      () => toast.error("Não foi possível copiar o nick")
    );
  }

  const deliveredOrders = orders.filter((o) => o.status === "entregue");
  const pendingOrders = orders.filter((o) => o.status === "pendente");

  const totalRevenue = deliveredOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);
  const pendingRevenue = pendingOrders.reduce((acc, o) => acc + Number(o.total || 0), 0);

  const filteredOrders = orders.filter((o) =>
    filter === "todos" ? true : o.status === filter
  );

  return (
    <div className="mt-6 space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-emerald-500/30 bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-emerald-400">
            <span>FATURADO (ENTREGUES)</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {formatPrice(totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-amber-400">
            <span>AGUARDANDO ENTREGA</span>
            <Clock className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {formatPrice(pendingRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-primary-glow">
            <span>VENDAS CONCLUÍDAS</span>
            <TrendingUp className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {deliveredOrders.length}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {deliveredOrders.length === 1 ? "pedido" : "pedidos"}
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex gap-1.5">
          {(
            [
              { id: "todos", label: `Todos (${orders.length})` },
              { id: "pendente", label: `Pendentes (${pendingOrders.length})` },
              { id: "entregue", label: `Entregues (${deliveredOrders.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                filter === tab.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="text-xs font-semibold text-primary-glow hover:underline"
        >
          Atualizar lista
        </button>
      </div>

      {loading ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Carregando histórico de pedidos...
        </p>
      ) : filteredOrders.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Nenhum pedido nesta categoria.
        </p>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isDelivered = order.status === "entregue";
            const dateLabel = new Date(order.created_at).toLocaleString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-border bg-card p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg text-primary-glow">
                      #{order.codigo}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isDelivered
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {isDelivered ? "Entregue" : "Aguardando entrega"}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{dateLabel}</span>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3 py-2">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Roblox: </span>
                    <strong className="text-foreground">@{order.roblox_nick}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyNick(order.roblox_nick)}
                    className="inline-flex items-center gap-1 rounded-lg bg-secondary px-2.5 py-1 text-xs font-semibold hover:bg-accent"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copiar nick
                  </button>
                </div>

                <ul className="space-y-1 text-sm">
                  {(order.itens ?? []).map((item, idx) => (
                    <li
                      key={`${order.id}-${idx}`}
                      className="flex items-center justify-between text-muted-foreground"
                    >
                      <span>
                        <strong className="text-foreground">{item.qty}x</strong>{" "}
                        {item.name}
                      </span>
                      <span>{formatPrice(Number(item.price) * Number(item.qty || 1))}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <div>
                    <span className="text-xs text-muted-foreground">Total: </span>
                    <span className="text-base font-bold text-primary-glow">
                      {formatPrice(Number(order.total))}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isDelivered && (
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => confirmDelivery
