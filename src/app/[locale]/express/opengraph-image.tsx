import { getTranslations } from "next-intl/server";

import { formatEuro } from "@/features/express/express-offer";
import { expressOffer } from "@/features/express/offer";
import { routing, type Locale } from "@/i18n/routing";
import { OG_SIZE, renderOgImage } from "@/lib/og/render";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Landing page in 1 day";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Link preview for ads and messengers: the price is in the eyebrow. */
export default async function Image({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "express" });
  const tm = await getTranslations({ locale, namespace: "meta" });
  const price = await formatEuro(expressOffer.price, locale);

  return renderOgImage({
    eyebrow: t("meta.ogEyebrow", { price }),
    title: t("meta.ogTitle"),
    description: t("meta.ogDescription"),
    footer: tm("ogFooter"),
  });
}
