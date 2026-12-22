import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { BuySection } from "@/components/buy/BuySection";
import { SHOP_COLORS, shopColorFromSlug, shopColorSlug } from "@/lib/shop-colors";

type PageProps = { params: Promise<{ color: string }> };

export function generateStaticParams() {
  return SHOP_COLORS.map((color) => ({ color: shopColorSlug(color.name) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { color: slug } = await params;
  const color = shopColorFromSlug(slug);
  if (!color) return {};
  return {
    title: `"${color.displayName}" TrueRack | Built True`,
    description: `Shop the "${color.displayName}" TrueRack. Explore product details and choose a standard or custom-name rack.`,
  };
}

export default async function TrueRackColorPage({ params }: PageProps) {
  const { color: slug } = await params;
  const color = shopColorFromSlug(slug);
  if (!color) notFound();

  return (
    <>
      <SiteHeader />
      <main>
        <BuySection key={color.name} productColor={color.name} />
      </main>
      <SiteFooter />
    </>
  );
}
