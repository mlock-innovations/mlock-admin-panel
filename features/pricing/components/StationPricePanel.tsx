'use client';

import { useCallback, useMemo, useState } from 'react';
import { IndianRupee, MapPin } from 'lucide-react';
import SlideOver from '@/components/overlay/SlideOver';
import IconTile from '@/components/shared/IconTile';
import MeterBar from '@/components/shared/MeterBar';
import SectionCard from '@/components/shared/SectionCard';
import ToneTag from '@/components/shared/ToneTag';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { percentOf } from '@/lib/percent';
import { formatDuration } from '@/utils/formatters';
import { comparisonRows } from '../lib/price-compare';
import type { PriceFormValue } from '../lib/price-form';
import { formatPrice, ruleInEffect } from '../lib/pricing-matrix';
import { sizeSource, sourceTag } from '../lib/size-status';
import type { CreateRulePayload, PriceScope, PricingRule, PricingSizeOption, UpdateRulePayload } from '../types/pricing.types';
import { SizePriceEditor } from './SizePriceEditor';
import { sizeIcon } from './size-icons';

interface StationPricePanelProps {
  scope: PriceScope;
  sizes: readonly PricingSizeOption[];
  rules: readonly PricingRule[];
  /** For each size, how many stations take their price from the default. */
  usedBy: Readonly<Record<string, number>>;
  onClose: () => void;
  onCreate: (payload: CreateRulePayload) => Promise<void>;
  onUpdate: (ruleId: string, payload: UpdateRulePayload) => Promise<void>;
}

const TAB_TRIGGER_CLASS = 'flex-none px-3';

// A size's editor is rebuilt from the saved data only when its own rule or the default it falls back to changes,
// so saving one size never wipes what you are typing in another.
function editorKey(rules: readonly PricingRule[], scope: PriceScope, size: string): string {
  const own = ruleInEffect(rules, scope.stationId, size);
  const fallback = ruleInEffect(rules, null, size);
  return `${size}:${own?.id ?? '-'}:${own?.updatedAt ?? '-'}:${fallback?.id ?? '-'}:${fallback?.updatedAt ?? '-'}`;
}

// The station's prices, laid out like the Station details panel: the station at a glance on the left,
// and tabs on the right (the price being edited, and what a customer pays for every size).
export function StationPricePanel({ scope, sizes, rules, usedBy, onClose, onCreate, onUpdate }: StationPricePanelProps) {
  const [live, setLive] = useState<Record<string, PriceFormValue | null>>({});
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState(sizes[0]?.size ?? '');
  const [tab, setTab] = useState('prices');
  const isDefault = scope.stationId === null;

  const onLive = useCallback((size: string, value: PriceFormValue | null) => {
    setLive((current) => (current[size] === value ? current : { ...current, [size]: value }));
  }, []);

  const entries = useMemo(
    () =>
      sizes.map(({ size, label }) => {
        const own = ruleInEffect(rules, scope.stationId, size);
        const fallback = ruleInEffect(rules, null, size);
        const source = sizeSource(own !== null, fallback !== null, isDefault);
        return { size, label, source, shown: own ?? (isDefault ? null : fallback) };
      }),
    [rules, sizes, scope.stationId, isDefault],
  );
  const ownCount = entries.filter((entry) => entry.source === 'own').length;
  const defaultCount = entries.filter((entry) => entry.source === 'default').length;
  const noneCount = entries.filter((entry) => entry.source === 'none').length;

  const rows = useMemo(() => comparisonRows(live, sizes.map((s) => s.size)), [live, sizes]);

  function selectSize(size: string) {
    setSelected(size);
    setTab('prices');
  }

  return (
    <SlideOver
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      size="wide"
      bare
      title={scope.stationName ?? 'Default prices'}
      subtitle={isDefault ? 'Charged at every station that has no price of its own.' : undefined}
      leading={<IconTile icon={isDefault ? IndianRupee : MapPin} tone="info" size={44} />}
      headerExtra={
        isDefault ? (
          <ToneTag tone="info">All stations</ToneTag>
        ) : ownCount > 0 ? (
          <ToneTag tone="warning">{ownCount === 1 ? '1 own price' : `${ownCount} own prices`}</ToneTag>
        ) : (
          <ToneTag tone="neutral">Uses default prices</ToneTag>
        )
      }
      footer={
        <Button type="button" variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <aside className="space-y-4 border-b border-border bg-muted/30 p-5 lg:min-h-0 lg:overflow-y-auto lg:border-r lg:border-b-0">
          <section aria-label="Price summary" className="rounded-2xl border border-border bg-card p-4 shadow-xs">
            <p className="text-xs text-muted-foreground">{isDefault ? 'Sizes on sale' : 'Own prices'}</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight text-foreground">
              {ownCount}
              <span className="text-lg font-medium text-muted-foreground"> / {sizes.length}</span>
            </p>
            <div className="mt-3">
              <MeterBar value={percentOf(ownCount, sizes.length)} label={isDefault ? 'Sizes on sale' : 'Sizes with an own price'} tone="info" width="100%" />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {isDefault
                ? 'Charged wherever a station has no price of its own'
                : ownCount === 0
                  ? 'Every size uses the default price'
                  : `${ownCount} of ${sizes.length} sizes differ from the default`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {isDefault ? (
                <ToneTag tone="success">{ownCount} on sale</ToneTag>
              ) : (
                <>
                  <ToneTag tone="warning">{ownCount} own</ToneTag>
                  <ToneTag tone="neutral">{defaultCount} default</ToneTag>
                </>
              )}
              <ToneTag tone={noneCount > 0 ? 'danger' : 'neutral'}>{noneCount} not sold</ToneTag>
            </div>
          </section>

          <SectionCard title="Sizes" action={<span className="text-xs text-muted-foreground">Click a size to edit</span>}>
            <ul className="space-y-2">
              {entries.map(({ size, label, source, shown }) => {
                const tag = sourceTag(source, isDefault);
                return (
                  <li key={size}>
                    <button
                      type="button"
                      aria-pressed={selected === size}
                      onClick={() => selectSize(size)}
                      className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left shadow-xs transition-all hover:-translate-y-px hover:bg-accent hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring aria-pressed:border-ring aria-pressed:bg-accent"
                    >
                      <IconTile icon={sizeIcon(size)} tone={source === 'none' ? 'danger' : 'info'} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-foreground">{label}</span>
                        <span className="block text-xs text-muted-foreground">
                          {shown ? `${formatPrice(shown.pricePerHourPaise)} per hour` : 'No price yet'}
                        </span>
                      </span>
                      <ToneTag tone={tag.tone}>{tag.label}</ToneTag>
                    </button>
                  </li>
                );
              })}
            </ul>
          </SectionCard>
        </aside>

        <div className="p-5 lg:min-h-0 lg:overflow-y-auto">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList variant="line" className="w-full justify-start border-b border-border">
              <TabsTrigger value="prices" className={TAB_TRIGGER_CLASS}>
                Prices
              </TabsTrigger>
              <TabsTrigger value="compare" className={TAB_TRIGGER_CLASS}>
                Customer pays
              </TabsTrigger>
            </TabsList>

            {/* Kept mounted while hidden, so what you have typed in one size survives switching sizes or tabs. */}
            <TabsContent value="prices" forceMount className="pt-4 data-[state=inactive]:hidden">
              {notice ? (
                <p role="status" className="mb-3 text-sm font-medium text-[var(--c-success)]">
                  {notice}
                </p>
              ) : null}
              {sizes.map(({ size, label }) => (
                <div key={size} hidden={size !== selected}>
                  <SizePriceEditor
                    key={editorKey(rules, scope, size)}
                    target={{ stationId: scope.stationId, stationName: scope.stationName, size }}
                    sizeLabel={label}
                    rules={rules}
                    stationsUsingDefault={usedBy[size] ?? 0}
                    onLive={onLive}
                    onNotice={setNotice}
                    onCreate={onCreate}
                    onUpdate={onUpdate}
                  />
                </div>
              ))}
            </TabsContent>

            <TabsContent value="compare" className="pt-4">
              <SectionCard title="What a customer pays">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="pb-2 text-left text-xs font-medium text-muted-foreground">Length</th>
                      {sizes.map(({ size, label }) => (
                        <th key={size} className={cn('pb-2 text-right text-xs font-medium', size === selected ? 'text-foreground' : 'text-muted-foreground')}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.minutes} className="border-t border-border">
                        <td className="py-2 text-muted-foreground">{formatDuration(row.minutes)}</td>
                        {sizes.map(({ size }) => {
                          const paise = row.paise[size];
                          return (
                            <td key={size} className={cn('py-2 text-right tabular-nums text-foreground', size === selected && 'font-semibold')}>
                              {paise === null || paise === undefined ? '—' : formatPrice(paise)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-3 text-xs text-muted-foreground">
                  Updates as you type. A dash means that length is outside the size&apos;s allowed range, or the form is not valid yet. Amounts are rounded to the nearest paisa.
                </p>
              </SectionCard>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </SlideOver>
  );
}
