import { CustomerReviews } from "@/components/proof/CustomerReviews";

export function SocialProof() {
  return (
    <section id="reviews" className="border-t border-ink-line bg-ink-raised">
      <div className="mx-auto max-w-site px-5 py-20 md:px-8">
        <p className="kicker">Reviews</p>
        <h2 className="display mt-4 text-3xl sm:text-5xl">
          Your TrueRack experience.
        </h2>
        <CustomerReviews />
      </div>
    </section>
  );
}
