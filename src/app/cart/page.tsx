import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { CartPage } from "@/components/cart/CartPage";

export default function CartRoute() {
  return (
    <>
      <SiteHeader />
      <main><CartPage /></main>
      <SiteFooter />
    </>
  );
}
