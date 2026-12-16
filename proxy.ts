// Password-protects the whole site. Runs before every request.
//
// The password lives in the SITE_PASSWORD environment variable (Vercel →
// Settings → Environment Variables, or .env.local on your Mac) and is never
// stored in the code. The browser shows its own sign-in box; any username works.
//
// If SITE_PASSWORD isn't set, `npm run dev` stays open for convenience, but a
// production build refuses every request rather than going public by accident.
import { NextResponse, type NextRequest } from "next/server";

function passwordFrom(header: string | null): string | null {
  if (!header?.startsWith("Basic ")) return null;
  try {
    const decoded = atob(header.slice("Basic ".length));
    return decoded.slice(decoded.indexOf(":") + 1);
  } catch {
    return null;
  }
}

// Compares every character so the response time doesn't reveal how much matched.
function sameText(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function proxy(request: NextRequest) {
  const expected = process.env.SITE_PASSWORD;

  if (!expected) {
    if (process.env.NODE_ENV !== "production") return NextResponse.next();
    return new NextResponse("Site locked: set SITE_PASSWORD to enable access.", { status: 503 });
  }

  const given = passwordFrom(request.headers.get("authorization"));
  if (given !== null && sameText(given, expected)) return NextResponse.next();

  return new NextResponse("Password required.", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="Explore Learning Ad Review", charset="UTF-8"' },
  });
}
