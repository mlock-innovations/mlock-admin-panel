import type { LucideIcon } from 'lucide-react';
import { TONE_SOFT_BG, TONE_TEXT, type Tone } from './tone';

interface IconTileProps {
  icon: LucideIcon;
  tone?: Tone;
  size?: number;
}

// A small rounded square with a tinted background and a coloured icon.
export default function IconTile({ icon: Icon, tone = 'info', size = 32 }: IconTileProps) {
  return (
    <span
      className="grid shrink-0 place-items-center rounded-lg"
      style={{ width: size, height: size, background: TONE_SOFT_BG[tone], color: TONE_TEXT[tone] }}
    >
      <Icon aria-hidden="true" size={Math.round(size * 0.55)} />
    </span>
  );
}
