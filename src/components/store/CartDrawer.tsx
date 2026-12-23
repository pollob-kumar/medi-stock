import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { removeFromCart, setCartQuantity, useCart } from "@/lib/cart";
import { fmtTk } from "@/lib/dates";
import { SITE_ROUTES } from "@/config/site.config";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

export function CartDrawer({
  open,
  onOpenChange,
  vatRate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vatRate: number;
}) {
  const cart = useCart();
  const navigate = useNavigate();

  const totalItems = cart.reduce((s, i) => s + i.quantity, 0);
  const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const vat = +(subtotal * (vatRate / 100)).toFixed(2);
  const net = +(subtotal + vat).toFixed(2);

  const medicineIds = cart.map((i) => i.medicineId);
  const ddi = useQuery({
    queryKey: ["store", "ddi", medicineIds],
    queryFn: () => api.clinical.checkDdi(medicineIds),
    enabled: open && medicineIds.length > 1,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col sm:max-w-md p-0">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="flex items-center gap-2 font-display text-xl">
            <ShoppingCart className="h-5 w-5 text-primary" />
            Your Medicine Cart ({totalItems})
          </SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-primary">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <p className="mt-4 font-medium text-slate-900">Your cart is empty</p>
              <p className="mt-1 text-sm text-slate-500">Add medicines to skip the pharmacy counter queue.</p>
              <Button variant="outline" className="mt-4" onClick={() => onOpenChange(false)}>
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
                        <span className="font-medium">
                          {a.medicineA} + {a.medicineB}
                        </span>{" "}
                        ({a.severity}): {a.recommendation}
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
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Rx
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">
                      {item.genericName} · {item.strength}
                    </div>
                    <div className="num mt-1 text-xs font-medium text-primary">{fmtTk(item.unitPrice)} / unit</div>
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
                        className="text-slate-400 hover:text-critical"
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
                <dd className="text-primary">{fmtTk(net)}</dd>
              </div>
            </dl>
            <Button
              className="h-11 w-full rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover"
              onClick={() => {
                onOpenChange(false);
                navigate({ to: SITE_ROUTES.checkout });
              }}
            >
              Proceed to Order & Payment
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
