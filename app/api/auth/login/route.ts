import { NextRequest, NextResponse } from 'next/server';

const COOKIE_NAME = 'mlock_admin_token';
const ADMIN_API_URL = process.env.NEXT_PUBLIC_ADMIN_API_URL ?? 'http://localhost:3010';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Forward credentials to booking-admin-service
    const upstream = await fetch(`${ADMIN_API_URL}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      return NextResponse.json(
        { error: data.message ?? 'Invalid credentials' },
        { status: upstream.status }
      );
    }

    const token = data.data?.token;
    if (!token) {
      return NextResponse.json(
        { error: 'No token received from auth service' },
        { status: 500 }
      );
    }

    // Set httpOnly cookie — JS in the browser cannot read this
    const response = NextResponse.json({ success: true });
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 8,
      path: '/',
    });

    return response;
  } catch (err) {
    console.error('Login route error:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
