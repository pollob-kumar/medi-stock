import { BrandLogo } from "./BrandLogo";
import { SITE_ROUTES } from "@/config/site.config";

export function AuthHeroPanel({
  titleLine1,
  titleLine2,
  subtitle,
  stats,
}: {
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  stats: readonly { label: string; value: string }[];
}) {
  return (
    <section className="relative hidden flex-col justify-between bg-gradient-to-br from-hero-from via-hero-via to-hero-to p-12 text-white lg:flex">
      <BrandLogo to={SITE_ROUTES.home} subtitle="" inverted />
      <div>
        <p className="font-display text-[42px] font-bold leading-[1.08] tracking-tight">
          {titleLine1}
          <br />
          {titleLine2}
        </p>
        <p className="mt-6 max-w-md text-sm leading-relaxed text-emerald-100/90">{subtitle}</p>
      </div>
      <dl className="num grid grid-cols-3 gap-6 border-t border-white/20 pt-6 text-xs">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-emerald-200">{s.label}</dt>
            <dd className="mt-1 font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
