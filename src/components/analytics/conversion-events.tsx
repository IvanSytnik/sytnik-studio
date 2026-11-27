"use client";

import { track } from "@vercel/analytics";
import { useEffect } from "react";

import { brand } from "@/lib/brand";

const CHANNELS: Record<string, string> = {
  [brand.contact.telegram.url]: "telegram",
  [brand.contact.whatsapp.url]: "whatsapp",
  [`mailto:${brand.contact.email}`]: "email",
};

/**
 * Conversion clicks for Vercel Web Analytics, from one document-level
 * listener instead of a client wrapper around every button:
 *
 * - `cta_click`: any link to the contact brief (`#contact`), with where it
 *   was clicked (`data-cta`, else the enclosing section id, else "page");
 * - `contact_click`: a direct Telegram / WhatsApp / email link.
 *
 * No personal data is sent. Custom events show up on Vercel plans that
 * support them; elsewhere `track` is a no-op.
 */
export function ConversionEvents() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.getAttribute("href") ?? "";

      const channel = CHANNELS[href];
      if (channel) {
        track("contact_click", { channel, from: placement(link) });
        return;
      }
      if (href.endsWith("#contact")) {
        track("cta_click", { from: placement(link) });
      }
    };
    document.addEventListener("click", onClick, { capture: true });
    return () =>
      document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}

function placement(link: HTMLElement) {
  return (
    link.closest<HTMLElement>("[data-cta]")?.dataset.cta ??
    link.closest("section[id]")?.id ??
    link.closest("header, footer")?.tagName.toLowerCase() ??
    "page"
  );
}
