import { Clock, ShieldCheck } from "lucide-react";
import { STORE_CONFIG } from "@/config/site.config";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function HowPickupModal({
  open,
  onOpenChange,
  pharmacyName,
  pharmacyAddress,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pharmacyName: string;
  pharmacyAddress?: string | undefined;
}) {
  const m = STORE_CONFIG.howPickupModal;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{m.title}</DialogTitle>
          <DialogDescription>{m.subtitle}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2 text-sm">
          {m.steps.map((s) => (
            <div key={s.step} className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-primary">
                {s.step}
              </div>
              <div>
                <div className="font-semibold text-slate-900">{s.title}</div>
                <p className="text-slate-600">{s.description}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-lg bg-accent p-3 text-xs text-emerald-900">
            <Clock className="h-4 w-4 shrink-0 text-primary" />
            <span>
              Pickup counter: {pharmacyName}
              {pharmacyAddress ? `, ${pharmacyAddress}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-primary" />
            <span>{m.rxNotice}</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
