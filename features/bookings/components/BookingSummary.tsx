import SectionCard from '@/components/shared/SectionCard';
import EntityLink from '@/components/shared/EntityLink';
import StackedDetails from '@/components/shared/StackedDetails';
import { TONE_TEXT } from '@/components/shared/tone';
import { lockerDetailHref, paymentDetailHref, stationDetailHref, userDetailHref, walletHref } from '@/utils/entity-links';
import { formatDate, formatDateOnly, formatDuration, formatRupees, formatTimeOnly } from '@/utils/formatters';
import { paymentRowLabel } from '../lib/booking-payments';
import type { BookingDetail, BookingPayment } from '../types/booking.types';

interface MoneyRowProps {
  label: string;
  value: string;
  color?: string;
  /** When set, the label becomes a link to this page. */
  href?: string;
  /** Screen-reader text for the link. */
  hrefLabel?: string;
}

function MoneyRow({ label, value, color, href, hrefLabel }: MoneyRowProps) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">
        {href ? (
          <EntityLink href={href} ariaLabel={hrefLabel}>
            {label}
          </EntityLink>
        ) : (
          label
        )}
      </dt>
      <dd className="font-medium tabular-nums text-foreground" style={color ? { color } : undefined}>
        {value}
      </dd>
    </div>
  );
}

function TimeBlock({ label, iso, align }: { label: string; iso: string; align?: 'right' }) {
  return (
    <div className={align === 'right' ? 'text-right' : undefined}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">{formatTimeOnly(iso)}</div>
      <div className="text-xs text-muted-foreground">{formatDateOnly(iso)}</div>
    </div>
  );
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// The left column of the booking detail: money, schedule, customer and place.
export function BookingSummary({ booking, payments = [] }: { booking: BookingDetail; payments?: BookingPayment[] }) {
  const breakdown = booking.price_breakdown;
  const position =
    booking.row_position != null && booking.column_position != null ? ` \u00b7 Row ${booking.row_position}, Col ${booking.column_position}` : '';
  const rate =
    booking.price_per_hour_paise != null ? `${formatRupees(booking.price_per_hour_paise)} per hour \u00b7 ${formatDuration(booking.duration_minutes)}` : null;
  const couponCode = breakdown?.coupon_code;
  const size = breakdown?.locker_size;
  const stationLabel = booking.station_city ? `${booking.station_name}, ${booking.station_city}` : booking.station_name;

  return (
    <>
      <section aria-label="Payment" className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
        <div className="bg-muted/50 px-4 py-4">
          <div className="text-xs font-medium text-muted-foreground">Final amount</div>
          <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-foreground">{formatRupees(booking.final_amount_paise)}</div>
          {rate ? <div className="mt-1 text-xs text-muted-foreground">{rate}</div> : null}
        </div>
        <dl className="space-y-2 border-t border-dashed border-border px-4 py-3 text-sm">
          <MoneyRow label="Base amount" value={formatRupees(booking.amount_paise)} />
          {booking.discount_paise > 0 ? (
            <MoneyRow
              label={couponCode ? `Discount \u00b7 ${couponCode}` : 'Discount'}
              value={`\u2212${formatRupees(booking.discount_paise)}`}
              color={TONE_TEXT.success}
            />
          ) : null}
          {booking.wallet_amount_paise > 0 ? <MoneyRow
              label="Paid via wallet"
              value={formatRupees(booking.wallet_amount_paise)}
              href={booking.user_id ? walletHref(booking.user_id) : undefined}
              hrefLabel="Open this customer's wallet"
            /> : null}
          {payments.map((payment) => (
            <MoneyRow
              key={payment.id}
              label={paymentRowLabel(payment)}
              value={formatRupees(payment.amount_paise)}
              href={paymentDetailHref(payment.id)}
              hrefLabel={`Open ${paymentRowLabel(payment)} in Payments`}
            />
          ))}
        </dl>
      </section>

      <SectionCard title="Schedule">
        <div className="flex items-center gap-3">
          <TimeBlock label="Starts" iso={booking.scheduled_start} />
          <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground">
              {formatDuration(booking.duration_minutes)}
            </span>
            <span aria-hidden="true" className="h-px w-full bg-border" />
          </div>
          <TimeBlock label="Ends" iso={booking.scheduled_end} align="right" />
        </div>
        <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">Booked on {formatDate(booking.created_at)}</p>
      </SectionCard>

      <SectionCard title="Customer">
        <StackedDetails
          items={[
            {
              label: 'Name',
              value: booking.user_id ? (
                <EntityLink href={userDetailHref(booking.user_id)} ariaLabel={`Open ${booking.user_name || 'this user'} in Users`}>
                  {booking.user_name || 'Unnamed user'}
                </EntityLink>
              ) : (
                booking.user_name || 'Unnamed user'
              ),
            },
            { label: 'Phone', value: booking.user_phone || '\u2014' },
          ]}
        />
      </SectionCard>

      <SectionCard title="Station and locker">
        <StackedDetails
          items={[
            {
              label: 'Station',
              value: booking.station_id ? (
                <EntityLink href={stationDetailHref(booking.station_id)} ariaLabel={`Open ${booking.station_name} in Stations`}>
                  {stationLabel}
                </EntityLink>
              ) : (
                stationLabel
              ),
            },
            {
              label: 'Locker',
              value:
                booking.station_id && booking.locker_id ? (
                  <EntityLink
                    href={lockerDetailHref(booking.station_id, booking.locker_id)}
                    ariaLabel={`Open locker ${booking.locker_number} in Lockers`}
                  >
                    {`${booking.locker_number}${position}`}
                  </EntityLink>
                ) : (
                  `${booking.locker_number}${position}`
                ),
            },
            ...(size ? [{ label: 'Size when booked', value: capitalise(size) }] : []),
          ]}
        />
      </SectionCard>

      {booking.cancellation_reason ? (
        <SectionCard title="Cancellation">
          <p className="text-sm" style={{ color: TONE_TEXT.danger }}>
            {booking.cancellation_reason}
          </p>
          {booking.cancelled_by ? <p className="mt-1.5 text-xs text-muted-foreground">Cancelled by: {booking.cancelled_by}</p> : null}
        </SectionCard>
      ) : null}
    </>
  );
}
