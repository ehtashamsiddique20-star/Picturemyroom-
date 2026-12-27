"use client";
import { usePathname } from "next/navigation";

// Sticky mobile action. It stays on pages where it helps visitors start,
// and hides on the Studio itself, where it overlapped the form and only
// linked back to the same page.
export default function MobileCta() {
  const pathname = usePathname();
  if (pathname === "/studio" || pathname.startsWith("/studio/")) return null;
  return (
    <div className="mobile-cta">
      <a className="cta" href="/studio">Design my room free</a>
    </div>
  );
}
