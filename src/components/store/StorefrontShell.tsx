import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  ShoppingCart,
  User as UserIcon,
  LogOut,
  Pill,
  FlaskConical,
  Syringe,
  Droplets,
  PackageCheck,
  LayoutGrid,
  Minus,
  Plus,
  Trash2,
  AlertTriangle,
  ShieldCheck,
  Clock,
  Sparkles,
  Store,
} from "lucide-react";
import { api } from "@/lib/api";
import { setSession, useUser } from "@/lib/auth";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/cart";
import { fmtTk } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Category } from "@/lib/types";

const categoryNav: { label: string; value: Category | ""; icon: typeof Pill }[] = [
  { label: "All Medicines", value: "", icon: LayoutGrid },
  { label: "Tablets", value: "Tablet", icon: Pill },
  { label: "Capsules", value: "Capsule", icon: Pill },
  { label: "Syrups & Liquids", value: "Syrup", icon: FlaskConical },
  { label: "Suspensions", value: "Suspension", icon: FlaskConical },
  { label: "Injections", value: "Injection", icon: Syringe },
  { label: "Ointments", value: "Ointment", icon: Sparkles },
  { label: "Saline & IV", value: "Saline", icon: Droplets },
];

export function StorefrontShell({
  children,
  searchValue = "",
  onSearchChange,
  activeCategory = "",
  onCategorySelect,
}: {
  children: ReactNode;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  activeCategory?: Category | "";
  onCategorySelect?: (cat: Category | "") => void;
}) {
  const user = useUser();
  const cart = useCart();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [localQ, setLocalQ] = useState(searchValue);
  const [cartOpen, setCartOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);

  const settings = useQuery({ queryKey: ["store", "settings"], queryFn: api.store.settings });
  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const vatRate = settings.data?.vatRate ?? 0;
  const vat = +(subtotal * (vatRate / 100)).toFixed(2);
  const net = +(subtotal + vat).toFixed(2);

  const medicineIds = cart.map((i) => i.medicineId);
  const ddi = useQuery({
    queryKey: ["store", "ddi", medicineIds],
    queryFn: () => api.clinical.checkDdi(medicineIds),
    enabled: cartOpen && medicineIds.length > 1,
  });

  const q = onSearchChange ? searchValue : localQ;
  const handleSearch = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setLocalQ(val);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (path !== "/") {
      navigate({ to: "/", search: q.trim() ? { q: q.trim() } : {} });
    }
  };

  const handleCatClick = (cat: Category | "") => {
    if (onCategorySelect && path === "/") {
      onCategorySelect(cat);
    } else {
      navigate({ to: "/", search: cat ? { category: cat } : {} });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-foreground flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#059669] text-white shadow-sm">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
                <rect x="10" y="4" width="4" height="16" rx="1" />
                <rect x="4" y="10" width="16" height="4" rx="1" />
              </svg>
            </span>
            <div>
              <div className="font-display text-xl font-semibold tracking-tight text-emerald-950 leading-none">
                MediStock
              </div>
              <div className="text-[10px] font-medium text-emerald-700">Express Pharmacy Pickup</div>
            </div>
          </Link>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative order-3 w-full md:order-2 md:mx-4 md:flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search medicines, generics, brands..."
              className="h-10 rounded-full border-slate-200 bg-slate-50/80 pl-10 pr-4 text-sm focus-visible:bg-white focus-visible:ring-emerald-600"
            />
          </form>

          {/* Right actions */}
          <div className="order-2 ml-auto flex items-center gap-2 md:order-3 md:ml-0">
            {!user ? (
              <>
                <Button variant="outline" size="sm" asChild className="rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                  <Link to="/login">
                    <UserIcon className="mr-1.5 h-3.5 w-3.5" />
                    Login
                  </Link>
                </Button>
                <Button size="sm" asChild className="rounded-lg bg-[#059669] text-white hover:bg-[#047857]">
                  <Link to="/signup">Sign up</Link>
                </Button>
              </>
            ) : (
              <>
                {(user.role === "ADMIN" || user.role === "PHARMACIST") && (
                  <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex rounded-lg border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100">
                    <Link to={user.role === "ADMIN" ? "/dashboard" : "/pos"}>
                      <Store className="mr-1.5 h-3.5 w-3.5" />
                      Staff Panel
                    </Link>
                  </Button>
                )}
                <Button variant="outline" size="sm" asChild className="rounded-lg border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
                  <Link to="/orders">
                    <PackageCheck className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                    <span className="hidden sm:inline">My Orders</span>
                    <span className="sm:hidden">Orders</span>
                  </Link>
                </Button>
                <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs md:flex">
                  <span className="font-medium text-slate-800 max-w-[110px] truncate">{user.name}</span>
                  <button
                    type="button"
                    aria-label="Sign out"
                    title="Sign out"
                    onClick={() => {
                      api.auth.logout().catch(() => {});
                      setSession(null, null);
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}

            <Button
              size="sm"
              onClick={() => setCartOpen(true)}
              className="relative rounded-lg bg-[#059669] px-3.5 text-white hover:bg-[#047857]"
            >
              <ShoppingCart className="mr-1.5 h-4 w-4" />
              <span>Cart</span>
              {totalItems > 0 && (
                <span className="num ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-bold text-[#059669]">
                  {totalItems}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Category Navigation Strip */}
        <div className="border-t border-slate-100 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <nav className="flex items-center gap-1 overflow-x-auto py-1.5 no-scrollbar">
              {categoryNav.map((c) => {
                const isActive = path === "/" && activeCategory === c.value;
                return (
                  <button
                    key={c.label}
                    type="button"
                    onClick={() => handleCatClick(c.value)}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors",
                      isActive
                        ? "bg-emerald-50 text-[#059669] ring-1 ring-emerald-200"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
                    )}
                  >
                    <c.icon className="h-3.5 w-3.5" />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:flex items-center gap-4 shrink-0 text-[13px]">
              <Link to="/orders" className={cn("font-medium transition-colors", path.startsWith("/orders") ? "text-[#059669]" : "text-slate-600 hover:text-[#059669]")}>
                Track Order
              </Link>
              <button type="button" onClick={() => setHowOpen(true)} className="font-medium text-slate-600 hover:text-[#059669]">
                How Pickup Works
              </button>
              {user && (
                <button
                  type="button"
                  onClick={() => {
                    api.auth.logout().catch(() => {});
                    setSession(null, null);
                  }}
                  className="md:hidden font-medium text-rose-600"
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-16 border-t border-emerald-100 bg-white py-8 text-sm text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <div className="font-semibold text-slate-900">{settings.data?.pharmacyName ?? "MediStock Pharmacy"} · {settings.data?.branch ?? "Dhaka"}</div>
            <div className="text-xs text-slate-500">{settings.data?.address} · Hotline: {settings.data?.phone}</div>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <Link to="/orders" className="hover:text-[#059669]">Track Pickup Token</Link>
            <button type="button" onClick={() => setHowOpen(true)} className="hover:text-[#059669]">Express Pickup Guide</button>
            <Link to="/login" className="hover:text-[#059669]">Admin & Pharmacist Login</Link>
          </div>
        </div>
      </footer>

      {/* Cart Drawer */}
      <Sheet open={cartOpen} onOpenChange={setCartOpen}>
        <SheetContent className="flex w-full flex-col sm:max-w-md p-0">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="flex items-center gap-2 font-display text-xl">
              <ShoppingCart className="h-5 w-5 text-[#059669]" />
              Your Medicine Cart ({totalItems})
            </SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
                  <ShoppingCart className="h-6 w-6" />
                </div>
                <p className="mt-4 font-medium text-slate-900">Your cart is empty</p>
                <p className="mt-1 text-sm text-slate-500">Add medicines to skip the pharmacy counter queue.</p>
                <Button variant="outline" className="mt-4" onClick={() => setCartOpen(false)}>
                  Browse medicines
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {ddi.data?.hasInteractions && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
                    <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      Potential Drug Interaction Notice
                    </div>
                    <ul className="mt-1.5 space-y-1">
                      {ddi.data.alerts.map((a) => (
                        <li key={a.id}>
                          <span className="font-medium">{a.medicineA} + {a.medicineB}</span> ({a.severity}): {a.recommendation}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {cart.map((item) => (
                  <div key={item.medicineId} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium text-slate-900 truncate">{item.brandName}</span>
                        {item.requiresPrescription && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">Rx</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{item.genericName} · {item.strength}</div>
                      <div className="num mt-1 text-xs font-medium text-emerald-700">{fmtTk(item.unitPrice)} / unit</div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center rounded-md border border-slate-200">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          className="px-2 py-1 text-slate-600 hover:bg-slate-50"
                          onClick={() => setCartQuantity(item.medicineId, item.quantity - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="num w-8 text-center text-xs font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          className="px-2 py-1 text-slate-600 hover:bg-slate-50"
                          onClick={() => setCartQuantity(item.medicineId, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="num text-sm font-semibold text-slate-900">{fmtTk(item.unitPrice * item.quantity)}</span>
                        <button
                          type="button"
                          aria-label="Remove item"
                          className="text-slate-400 hover:text-rose-600"
                          onClick={() => removeFromCart(item.medicineId)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="border-t bg-slate-50/70 px-5 py-4 space-y-3">
              <dl className="num space-y-1 text-sm">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd>{fmtTk(subtotal)}</dd>
                </div>
                {vat > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <dt>VAT ({vatRate}%)</dt>
                    <dd>{fmtTk(vat)}</dd>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2 text-base font-semibold text-slate-900">
                  <dt>Total Payable</dt>
                  <dd className="text-[#059669]">{fmtTk(net)}</dd>
                </div>
              </dl>
              <Button
                className="h-11 w-full rounded-lg bg-[#059669] text-white hover:bg-[#047857]"
                onClick={() => {
                  setCartOpen(false);
                  navigate({ to: "/checkout" });
                }}
              >
                Proceed to Order & Payment
              </Button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* How Express Pickup Works Dialog */}
      <Dialog open={howOpen} onOpenChange={setHowOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Skip the Queue with Express Pickup</DialogTitle>
            <DialogDescription>Order & pay online — MediStock packs your medicines before you arrive.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2 text-sm">
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-[#059669]">1</div>
              <div>
                <div className="font-semibold text-slate-900">Browse & Order Online</div>
                <p className="text-slate-600">Add your required medicines to cart and pay instantly with bKash, Nagad, Card, or choose Pay at Pickup.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-[#059669]">2</div>
              <div>
                <div className="font-semibold text-slate-900">MediStock Packs Your Packet (FEFO Verified)</div>
                <p className="text-slate-600">Our pharmacist immediately reserves and packs your medicines from the freshest verified batches and marks your order Ready for Pickup.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-[#059669]">3</div>
              <div>
                <div className="font-semibold text-slate-900">Show Pickup Token & Collect</div>
                <p className="text-slate-600">Walk straight to the Express Pickup desk, show your token (e.g. PK-401), and collect your sealed packet with zero waiting.</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-900">
              <Clock className="h-4 w-4 shrink-0 text-[#059669]" />
              <span>Pickup counter: {settings.data?.pharmacyName ?? "Shifa Community Pharmacy"}, {settings.data?.address}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              <span>Prescription medicines require showing your prescription at pickup.</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
