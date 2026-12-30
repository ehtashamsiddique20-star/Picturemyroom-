// Internal traffic rules for Google Analytics.
//
// Tash and Muse testing must never count as real visitors. A browser
// is internal when it is on a local or preview host, when it carries
// the saved internal flag, or when the current page was opened with
// the internal link. Opening the clear link removes the saved flag
// for testing. Signed in owner detection happens through the server
// usage check in the consent component, so owner emails never need
// to be written into client code.

export const INTERNAL_STORAGE_KEY = "pmr.internalTraffic.v1";
export const INTERNAL_PARAM = "pmr_internal";

export type InternalParamAction = "mark" | "clear" | null;

export function isInternalHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  return (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "[::1]" ||
    host === "vercel.app" ||
    host.endsWith(".vercel.app")
  );
}

export function internalParamAction(search: string): InternalParamAction {
  const value = new URLSearchParams(search).get(INTERNAL_PARAM);
  if (value === "1") return "mark";
  if (value === "0") return "clear";
  return null;
}

export function cleanInternalParam(url: string): string {
  const parsed = new URL(url);
  parsed.searchParams.delete(INTERNAL_PARAM);
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

export function isInternalTraffic(input: {
  hostname: string;
  storedFlag: string | null;
  search: string;
}): boolean {
  const action = internalParamAction(input.search);
  if (action === "mark") return true;
  if (isInternalHostname(input.hostname)) return true;
  // A clear link removes the saved flag. It does not turn a local or
  // preview host into real visitor traffic.
  if (action === "clear") return false;
  return input.storedFlag === "1";
}
