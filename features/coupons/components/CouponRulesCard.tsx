import ToneTag from '@/components/shared/ToneTag';
import { COUPON_STATUS_LABEL, COUPON_STATUS_TONE } from '../lib/coupon-list';
import { describeCoupon, type CouponInfo } from '../lib/coupon-rules';

interface CouponRulesCardProps {
  coupon: CouponInfo;
  /** The moment the status (active, expired...) is worked out for. */
  now: Date;
}

// What the coupon does, in one place: the discount, its status and its rules.
export function CouponRulesCard({ coupon, now }: CouponRulesCardProps) {
  const { headline, status, rules, description, created } = describeCoupon(coupon, now);

  return (
    <section aria-label="Coupon details" className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xl font-semibold text-foreground">{headline}</div>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        <ToneTag tone={COUPON_STATUS_TONE[status]}>{COUPON_STATUS_LABEL[status]}</ToneTag>
      </div>

      <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm text-foreground sm:grid-cols-2">
        {rules.map((line) => (
          <li key={line} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-muted-foreground/50" />
            {line}
          </li>
        ))}
      </ul>

      <p className="mt-4 text-xs text-muted-foreground">{created}</p>
    </section>
  );
}
