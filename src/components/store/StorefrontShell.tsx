import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { SITE_BRAND } from "@/config/site.config";
import { StoreHeader } from "./StoreHeader";
import { StoreFooter } from "./StoreFooter";
import { CartDrawer } from "./CartDrawer";
import { HowPickupModal } from "./HowPickupModal";
import type { Category } from "@/lib/types";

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
  const [cartOpen, setCartOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const settings = useQuery({ queryKey: ["store", "settings"], queryFn: api.store.settings });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <StoreHeader
        searchValue={searchValue}
        onSearchChange={onSearchChange}
        activeCategory={activeCategory}
        onCategorySelect={onCategorySelect}
        onOpenCart={() => setCartOpen(true)}
        onOpenHowPickup={() => setHowOpen(true)}
      />

      <main className="flex-1">{children}</main>

      <StoreFooter pharmacy={settings.data} onOpenHowPickup={() => setHowOpen(true)} />

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        vatRate={settings.data?.vatRate ?? 0}
      />

      <HowPickupModal
        open={howOpen}
        onOpenChange={setHowOpen}
        pharmacyName={settings.data?.pharmacyName ?? SITE_BRAND.defaultPharmacyName}
        pharmacyAddress={settings.data?.address}
      />
    </div>
  );
}
