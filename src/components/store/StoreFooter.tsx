import { Link } from "@tanstack/react-router";
import { STORE_FOOTER_LINKS } from "@/config/navigation.config";
import { SITE_BRAND } from "@/config/site.config";
import type { PublicPharmacyInfo } from "@/lib/api";

export function StoreFooter({
  pharmacy,
  onOpenHowPickup,
}: {
  pharmacy?: PublicPharmacyInfo | undefined;
  onOpenHowPickup: () => void;
}) {
  return (
    <footer className="mt-16 border-t border-emerald-100 bg-white py-8 text-sm text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <div className="font-semibold text-slate-900">
            {pharmacy?.pharmacyName ?? SITE_BRAND.defaultPharmacyName} · {pharmacy?.branch ?? SITE_BRAND.defaultBranch}
          </div>
          <div className="text-xs text-slate-500">
            {pharmacy?.address} {pharmacy?.phone ? `· Hotline: ${pharmacy.phone}` : ""}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {STORE_FOOTER_LINKS.map((item) =>
            item.type === "howPickup" ? (
              <button key={item.label} type="button" onClick={onOpenHowPickup} className="hover:text-primary">
                {item.label}
              </button>
            ) : (
              <Link key={item.label} to={item.to} className="hover:text-primary">
                {item.label}
              </Link>
            ),
          )}
        </div>
      </div>
    </footer>
  );
}
