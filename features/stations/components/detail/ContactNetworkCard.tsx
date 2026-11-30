'use client';

import SecretField from '@/components/shared/SecretField';
import StackedDetails from '@/components/shared/StackedDetails';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { stationTypeLabel } from '../../lib/station-display';
import type { Station } from '../../types/station.types';

const DASH = '\u2014';

function joinParts(parts: Array<string | null | undefined>): string {
  const filled = parts.filter((part): part is string => typeof part === 'string' && part !== '');
  return filled.length > 0 ? filled.join(', ') : DASH;
}

function PhoneLink({ phone }: { phone: string | null }) {
  if (!phone) return <>{DASH}</>;
  return (
    <a href={`tel:${phone.replace(/[^+\d]/g, '')}`} className="text-primary hover:underline">
      {phone}
    </a>
  );
}

// Two small tabs in one card: how to reach the station, and how it connects.
export function ContactNetworkCard({ station }: { station: Station }) {
  return (
    <section aria-label="Contact and network" className="rounded-2xl border border-border bg-card p-4 shadow-xs">
      <Tabs defaultValue="contact">
        <TabsList variant="line" className="w-full justify-start border-b border-border">
          <TabsTrigger value="contact" className="flex-none px-3">
            Contact
          </TabsTrigger>
          <TabsTrigger value="network" className="flex-none px-3">
            Network
          </TabsTrigger>
        </TabsList>
        <TabsContent value="contact" className="pt-4">
          <StackedDetails
            items={[
              { label: 'Phone', value: <PhoneLink phone={station.contact_phone} /> },
              { label: 'Address', value: joinParts([station.address_line1, station.address_line2]) },
              { label: 'Area', value: station.area ?? DASH },
              { label: 'Landmark', value: station.landmark ?? DASH },
              { label: 'Pincode', value: station.pincode || DASH },
              { label: 'Type', value: stationTypeLabel(station) ?? DASH },
            ]}
          />
        </TabsContent>
        <TabsContent value="network" className="pt-4">
          <StackedDetails
            items={[
              { label: 'WiFi name', value: station.wifi_ssid ?? DASH },
              { label: 'WiFi password', value: <SecretField value={station.wifi_password} label="WiFi password" /> },
              { label: 'MQTT client', value: station.mqtt_client_id ?? DASH },
            ]}
          />
        </TabsContent>
      </Tabs>
    </section>
  );
}
