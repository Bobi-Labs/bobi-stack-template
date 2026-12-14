/**
 * Where to send someone after they sign in. Only a path on this site is allowed: "//evil.com" and
 * "https://evil.com" would turn the sign-in page into an open redirect that phishing links can borrow.
 */
export function safeNext(next: string | null | undefined, fallback = "/states"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  try {
    // A path that parses to another origin (for example "/\t/evil.com") is refused too.
    const url = new URL(next, "http://local.invalid");
    if (url.origin !== "http://local.invalid") return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
