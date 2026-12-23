import { Link } from "@tanstack/react-router";
import { SITE_BRAND, SITE_ROUTES } from "@/config/site.config";
import { cn } from "@/lib/utils";

/**
 * Global MediStock Logo Mark + Title.
 * Change the icon SVG, shape, or text here and it updates across Storefront, Admin Sidebar, and Auth pages.
 */
export function BrandLogoIcon({
  size = "md",
  inverted = false,
  className,
}: {
  size?: "sm" | "md";
  inverted?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg shadow-xs",
        size === "sm" ? "h-7 w-7 rounded-md" : "h-9 w-9",
        inverted ? "bg-white text-primary" : "bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg
        viewBox="0 0 24 24"
        className={size === "sm" ? "h-4 w-4" : "h-5 w-5"}
        fill="currentColor"
        aria-hidden="true"
      >
        <rect x="10" y="4" width="4" height="16" rx="1" />
        <rect x="4" y="10" width="16" height="4" rx="1" />
      </svg>
    </span>
  );
}

export function BrandLogo({
  to = SITE_ROUTES.home,
  subtitle = SITE_BRAND.storeSubtitle,
  size = "md",
  inverted = false,
  className,
}: {
  to?: string;
  subtitle?: string;
  size?: "sm" | "md";
  inverted?: boolean;
  className?: string;
}) {
  return (
    <Link to={to} className={cn("flex items-center gap-2.5 shrink-0 hover:opacity-95", className)}>
      <BrandLogoIcon size={size} inverted={inverted} />
      <div>
        <div
          className={cn(
            "font-display font-bold tracking-tight leading-none",
            size === "sm" ? "text-lg" : "text-xl",
            inverted ? "text-white" : "text-emerald-950",
          )}
        >
          {SITE_BRAND.name}
        </div>
        {subtitle && (
          <div
            className={cn(
              "text-[10px] font-medium",
              inverted ? "text-emerald-100" : "text-primary",
            )}
          >
            {subtitle}
          </div>
        )}
      </div>
    </Link>
  );
}
