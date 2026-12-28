import { cookies } from "next/headers";

const COOKIE_NAME = "auth_token";

/** Server-only: reads the httpOnly auth cookie set by /api/auth/login. */
export async function getIsAuthenticated(): Promise<boolean> {
    const store = await cookies();
    return !!store.get(COOKIE_NAME)?.value;
}
