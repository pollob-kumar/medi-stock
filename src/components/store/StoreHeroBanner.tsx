import { Link } from "@tanstack/react-router";
import { ArrowRight, PackageCheck } from "lucide-react";
import { STORE_CONFIG } from "@/config/site.config";
import { Button } from "@/components/ui/button";

export function StoreHeroBanner() {
  const { title, subtitle, ctaLabel, ctaTo } = STORE_CONFIG.hero;
  return (
    <section className="mb-6 flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-gradient-to-r from-hero-from via-hero-via to-hero-to px-5 py-4 text-white shadow-sm sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5">
        <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15 sm:flex">
          <PackageCheck className="h-5 w-5 text-emerald-100" />
        </div>
        <div>
          <h1 className="font-display text-lg font-semibold leading-snug sm:text-xl">{title}</h1>
          <p className="mt-0.5 text-xs text-emerald-100/90 sm:text-sm">{subtitle}</p>
        </div>
      </div>
      <Button asChild size="sm" className="shrink-0 bg-white text-emerald-900 hover:bg-emerald-50">
        <Link to={ctaTo}>
          {ctaLabel}
          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
        </Link>
      </Button>
    </section>
  );
}
