import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/lib/env';

const COOKIE_NAME = 'auth_token';

export async function POST(req: NextRequest) {
    const body = await req.json();

    const apiRes = await fetch(`${env.API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
    });

    if (!apiRes.ok) {
        const error = await apiRes.json().catch(() => ({ error: 'Login failed' }));
        return NextResponse.json(error, { status: apiRes.status });
    }

    const { token } = await apiRes.json();

    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
    });
    console.log("cookie", res.cookies.get(COOKIE_NAME))
    return res;
}
