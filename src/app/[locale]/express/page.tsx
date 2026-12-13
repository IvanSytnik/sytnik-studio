import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { MobileContactBar } from "@/components/contact/mobile-contact-bar";
import { ContactSection } from "@/features/contact/contact-section";
import { ExpressOffer, formatEuro } from "@/features/express/express-offer";
import {
  EXPRESS_NEED,
  INCLUDED,
  QUESTIONS,
  expressOffer,
} from "@/features/express/offer";
import { routing, type Locale } from "@/i18n/routing";
import { brand } from "@/lib/brand";
import { languageAlternates, localizedUrl } from "@/lib/urls";

const PATH = "/express";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/**
 * Written to be shared on its own (ads, messengers): the title carries the
 * price, and the preview image comes from ./opengraph-image.tsx.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "express.meta" });
  const price = await formatEuro(expressOffer.price, locale);
  const title = t("title", { price });
  const description = t("description", { price });

  return {
    title,
    description,
    alternates: {
      canonical: localizedUrl(locale, PATH),
      languages: languageAlternates(PATH),
    },
    openGraph: {
      type: "website",
      title,
      description,
      url: localizedUrl(locale, PATH),
      siteName: brand.fullName,
      locale,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function ExpressPage({
  params,
}: {
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("express");
  const extraLanguage = await formatEuro(
    expressOffer.extraLanguagePrice,
    locale
  );
  const url = localizedUrl(locale, PATH);

  // A priced Service plus its FAQ. Values are static strings from the
  // offer config and messages — no user input reaches this script tag.
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: t("title"),
      description: t("lead"),
      url,
      provider: {
        "@type": "Person",
        name: brand.name,
        url: localizedUrl(locale, "/"),
      },
      areaServed: "Europe",
      serviceOutput: INCLUDED.map((k) => t(`included.items.${k}`)).join("; "),
      offers: {
        "@type": "Offer",
        price: expressOffer.price,
        priceCurrency: "EUR",
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: QUESTIONS.map((key) => ({
        "@type": "Question",
        name: t(`faq.items.${key}.q`),
        acceptedAnswer: {
          "@type": "Answer",
          text:
            key === "extend"
              ? t("faq.items.extend.a", { price: extraLanguage })
              : t(`faq.items.${key}.a`),
        },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ExpressOffer variant="page" />
      <ContactSection preselect={EXPRESS_NEED} />
      <MobileContactBar
        ctaLabel={t("cta")}
        telegramUrl={brand.contact.telegram.url}
        whatsappUrl={brand.contact.whatsapp.url}
      />
    </>
  );
}
