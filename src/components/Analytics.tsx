"use client";

// Fires a cookieless page view on first load and on every client-side route
// change. Rendered once from the root layout. Renders nothing.

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { trackPageview } from "@/lib/analytics";

export default function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    trackPageview();
  }, [pathname]);

  return null;
}
