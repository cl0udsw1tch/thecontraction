// e.g. app/api/articles/route.ts
import { cookies } from 'next/headers';
import { env } from '@/lib/env';
import { NextResponse } from 'next/server';
import { createApiClient } from '@/lib/api-client';

// export async function GET() {
//     const token = (await cookies()).get('auth_token')?.value;
//     const res = await fetch(`${env.API_URL}/articles`, {
//         headers: { Authorization: `Bearer ${token}` },
//     });
//     return NextResponse.json(await res.json(), { status: res.status });
// }

export async function GET() {
    const token = (await cookies()).get('auth_token')?.value;
    const res = await createApiClient(env.API_URL).getArticles({
        headers: {
            Authorization: `Bearer ${token}`
        }
    })
    return NextResponse.json(res)
}
