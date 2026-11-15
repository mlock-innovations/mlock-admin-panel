import { Box, Boxes, Package, Smartphone, type LucideIcon } from 'lucide-react';

const SIZE_ICON: Record<string, LucideIcon> = { small: Box, medium: Package, large: Boxes, phone: Smartphone };

/** The icon for a locker size, with a plain package as the fallback for any size not listed. */
export function sizeIcon(size: string): LucideIcon {
  return SIZE_ICON[size] ?? Package;
}
