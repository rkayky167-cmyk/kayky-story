import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useLocation,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Home } from "lucide-react";

import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/lib/cart";
import { CartButton, CartDrawer } from "@/components/CartDrawer";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "KAYKY STORY" },
      { name: "description", content: "Loja de itens de Steal a Brainrot: bases e brainrots." },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "KAYKY STORY" },
      { property: "og:description", content: "Loja de itens de Steal a Brainrot: bases e brainrots." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Bungee&family=Inter:wght@400;600;700&display=swap" },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();
  const [inReviewsSection, setInReviewsSection] = useState(false);

  useEffect(() => {
    if (location.pathname !== "/") {
      setInReviewsSection(false);
      return;
    }

    const checkScrollPosition = () => {
      const reviewsEl = document.getElementById("avaliacoes");
      if (!reviewsEl) {
        setInReviewsSection(false);
        return;
      }
      const rect = reviewsEl.getBoundingClientRect();
      setInReviewsSection(rect.top <= 180);
    };

    checkScrollPosition();
    window.addEventListener("scroll", checkScrollPosition, { passive: true });
    return () => window.removeEventListener("scroll", checkScrollPosition);
  }, [location.pathname, location.hash]);

  const isHomeActive = location.pathname === "/" && !inReviewsSection;
  const isReviewsActive = location.pathname === "/" && inReviewsSection;

  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
          <nav className="mx-auto flex max-w-6xl items-center justify-between gap-1 px-2.5 py-2.5 sm:px-4 sm:py-3">
            <Link
              to="/"
              onClick={() => {
                if (location.pathname === "/") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className="shrink-0 font-display text-xs sm:text-xl"
            >
              KAYKY <span className="text-primary-glow">STORY</span>
            </Link>
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <Link
                to="/"
                onClick={() => {
                  if (location.pathname === "/") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:py-2 sm:text-sm ${
                  isHomeActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="hidden md:inline">Home</span>
              </Link>
              <Link
                to="/bases"
                className="rounded-full px-2 py-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground sm:px-3 sm:py-2 sm:text-sm"
                activeProps={{ className: "bg-primary text-primary-foreground" }}
              >
                Bases
              </Link>
              <Link
                to="/brainrots"
                className="rounded-full px-2 py-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground sm:px-3 sm:py-2 sm:text-sm"
                activeProps={{ className: "bg-primary text-primary-foreground" }}
              >
                Brainrots
              </Link>
              <Link
                to={"/pedidos" as any}
                className="rounded-full px-2 py-1.5 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground sm:px-3 sm:py-2 sm:text-sm"
                activeProps={{ className: "bg-primary text-primary-foreground" }}
              >
                Pedidos
              </Link>
              <Link
                to="/"
                hash="avaliacoes"
                onClick={() => {
                  if (location.pathname === "/") {
                    document.getElementById("avaliacoes")?.scrollIntoView({ behavior: "smooth" });
                  }
                }}
                className={`rounded-full px-2 py-1.5 text-[11px] font-semibold transition sm:px-3 sm:py-2 sm:text-sm ${
                  isReviewsActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Avaliações
              </Link>
              <CartButton />
            </div>
          </nav>
        </header>
        <Outlet />
        <footer className="mt-16 border-t border-border py-6 text-center text-xs text-muted-foreground">
          © KAYKY STORY · <Link to={"/pedidos" as any} className="underline">Meus Pedidos</Link> · <Link to="/admin" className="underline">Painel</Link>
        </footer>
        <CartDrawer />
        <Toaster position="top-center" />
      </CartProvider>
    </QueryClientProvider>
  );
}
// FIM DO ROOT
