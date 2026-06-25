import type { Coupon, CreateCouponPayload } from '../types/coupon.types';

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 401) { window.location.href = '/login'; throw new Error('Unauthenticated'); }
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchCoupons(isActive?: string): Promise<Coupon[]> {
  const params = new URLSearchParams();
  if (isActive !== '') params.set('isActive', isActive ?? '');
  const res = await fetch(`/api/admin/coupons?${params.toString()}`);
  return handleResponse<Coupon[]>(res);
}

export async function createCoupon(payload: CreateCouponPayload): Promise<void> {
  const res = await fetch('/api/admin/coupons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  await handleResponse<unknown>(res);
}

export async function deactivateCoupon(couponId: string): Promise<void> {
  const res = await fetch(`/api/admin/coupons/${couponId}`, { method: 'PATCH' });
  await handleResponse<unknown>(res);
}
