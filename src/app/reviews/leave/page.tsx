import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ReviewSubmissionForm } from "@/components/proof/ReviewSubmissionForm";

export default function LeaveReviewPage() {
  return (
    <>
      <SiteHeader />
      <main className="min-h-screen border-t border-ink-line bg-ink px-5 pb-20 pt-32 md:px-8">
        <div className="mx-auto max-w-2xl">
          <p className="kicker">Customer reviews</p>
          <h1 className="display mt-4 text-4xl sm:text-5xl">Leave a Review.</h1>
          <p className="mt-4 text-paper-mute">
            Please wait until your rack arrives and you’ve had a chance to try it.
            Reviews are checked before they appear.
          </p>
          <ReviewSubmissionForm />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
