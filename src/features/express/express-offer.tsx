import { getFormatter, getTranslations } from "next-intl/server";
import { FiArrowRight, FiCheck, FiMinus, FiPlus } from "react-icons/fi";

import { Container } from "@/components/layout/container";
import { buttonVariants } from "@/components/ui/button";
import { Link, type Locale } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import {
  EXCLUDED,
  EXPRESS_NEED,
  INCLUDED,
  NEEDED,
  QUESTIONS,
  expressOffer,
} from "./offer";

/** Euro amount as the locale writes it: "€300" in en, "300 €" in de/ru/uk. */
export async function formatEuro(amount: number, locale?: Locale) {
  const format = await getFormatter(locale ? { locale } : undefined);
  return format.number(amount, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  });
}

/**
 * "Landing page in 1 day" — a fixed-scope, fixed-price offer. The same
 * block sits right after the hero on the home page (variant "section",
 * compact: title, price, the day and a CTA to /express) and is the body of
 * /express (variant "page": the full offer, and it owns the H1).
 *
 * On /express the CTA scrolls to the contact brief and, via
 * `data-preselect`, ticks the "Landing page in 1 day" chip there, so the
 * lead arrives tagged.
 * Server Component, no JavaScript of its own.
 */
export async function ExpressOffer({
  variant = "section",
}: {
  variant?: "section" | "page";
}) {
  const t = await getTranslations("express");
  const price = await formatEuro(expressOffer.price);
  const extraLanguage = await formatEuro(expressOffer.extraLanguagePrice);
  const isPage = variant === "page";
  const Heading = isPage ? "h1" : "h2";

  return (
    <section
      id="express"
      aria-labelledby="express-heading"
      className={cn(
        "scroll-mt-14",
        isPage ? "pb-10 pt-8 sm:pb-12 sm:pt-10" : "pb-10 sm:pb-12"
      )}
    >
      <Container>
        {isPage && (
          <Link
            href="/#services"
            className="mb-8 inline-flex items-center gap-2 rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <FiArrowRight aria-hidden className="h-4 w-4 rotate-180" />
            {t("back")}
          </Link>
        )}

        <div
          data-cta="express"
          className="rounded-xl border-2 border-accent bg-card px-5 py-7 sm:px-8 sm:py-9 lg:px-10"
        >
          {/* Offer: what, how much, how many, book */}
          <div
            className={cn(
              "grid gap-8 lg:grid-cols-12 lg:gap-10",
              isPage ? "lg:items-end" : "lg:items-center"
            )}
          >
            <div className="lg:col-span-7">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {t("eyebrow")}
              </p>
              <Heading
                id="express-heading"
                className={cn(
                  "mt-3 text-balance font-semibold tracking-tight",
                  isPage
                    ? "text-4xl leading-[1.05] tracking-[-0.03em] sm:text-5xl lg:text-6xl"
                    : "text-3xl sm:text-4xl lg:text-5xl"
                )}
              >
                {t("title")}
              </Heading>
              {isPage && (
                <p className="mt-4 max-w-[56ch] text-pretty leading-relaxed text-muted-foreground sm:text-lg">
                  {t("lead")}
                </p>
              )}
            </div>

            <div className="lg:col-span-5">
              <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
                <p className="flex flex-col">
                  <span className="text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">
                    {price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {t("priceLabel")}
                  </span>
                </p>
                {isPage && (
                  <p className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-sm">
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full bg-emerald-500"
                    />
                    {t("slots", { count: expressOffer.slotsPerWeek })}
                  </p>
                )}
              </div>
              <div className="mt-6">
                {isPage ? (
                  <a
                    href="#contact"
                    data-preselect={EXPRESS_NEED}
                    className={buttonVariants({
                      variant: "accent",
                      size: "lg",
                    })}
                  >
                    {t("cta")}
                  </a>
                ) : (
                  <Link
                    href="/express"
                    className={buttonVariants({
                      variant: "accent",
                      size: "lg",
                    })}
                  >
                    {t("cta")}
                    <FiArrowRight aria-hidden className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* The day */}
          <div
            className={cn(
              "border-t border-border",
              isPage ? "mt-10 pt-8" : "mt-8 pt-6"
            )}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className="font-semibold tracking-tight">
                {t("timeline.title")}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t("timeline.timezone")}
              </p>
            </div>
            <ol
              className={cn(
                "grid sm:grid-cols-2 lg:grid-cols-4 lg:gap-0",
                isPage ? "mt-6 gap-6" : "mt-5 gap-4"
              )}
            >
              {expressOffer.timeline.map((step, i) => (
                <li
                  key={step.key}
                  className="relative border-l border-border pl-5 lg:border-l-0 lg:border-t lg:pl-0 lg:pr-6 lg:pt-5"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -left-[5px] top-1.5 h-[9px] w-[9px] rounded-full lg:-top-[5px] lg:left-0",
                      i === expressOffer.timeline.length - 1
                        ? "bg-accent"
                        : "border border-foreground/40 bg-card"
                    )}
                  />
                  <p className="font-mono text-sm font-medium tabular-nums">
                    <time>{step.time}</time>
                  </p>
                  <p className="mt-1 font-medium">
                    {t(`timeline.steps.${step.key}.title`)}
                  </p>
                  {isPage && (
                    <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">
                      {t(`timeline.steps.${step.key}.text`)}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>

          {/* Scope and FAQ: /express only */}
          {isPage && (
            <>
              <div className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-3 md:gap-10">
                <ScopeList
                  title={t("included.title")}
                  icon="check"
                  items={INCLUDED.map((k) => t(`included.items.${k}`))}
                />
                <ScopeList
                  title={t("needed.title")}
                  icon="dot"
                  items={NEEDED.map((k) => t(`needed.items.${k}`))}
                />
                <div>
                  <ScopeList
                    title={t("excluded.title")}
                    icon="minus"
                    items={EXCLUDED.map((k) =>
                      k === "languages"
                        ? t("excluded.items.languages", {
                            price: extraLanguage,
                          })
                        : t(`excluded.items.${k}`)
                    )}
                  />
                  <p className="mt-4 text-sm text-muted-foreground">
                    {t.rich("excluded.regular", {
                      link: (chunks) => (
                        <Link
                          href="/#service-landing-pages"
                          className="font-medium text-foreground underline underline-offset-4 hover:decoration-accent"
                        >
                          {chunks}
                        </Link>
                      ),
                    })}
                  </p>
                </div>
              </div>

              {/* FAQ */}
              <div className="mt-10 grid gap-4 border-t border-border pt-8 lg:grid-cols-12 lg:gap-10">
                <h3 className="font-semibold tracking-tight lg:col-span-4">
                  {t("faq.title")}
                </h3>
                <div className="border-b border-border lg:col-span-8">
                  {QUESTIONS.map((key) => (
                    <details key={key} className="group border-t border-border">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-4 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                        {t(`faq.items.${key}.q`)}
                        <FiPlus
                          aria-hidden
                          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-45"
                        />
                      </summary>
                      <p className="max-w-[62ch] text-pretty pb-5 leading-relaxed text-muted-foreground">
                        {key === "extend"
                          ? t("faq.items.extend.a", { price: extraLanguage })
                          : t(`faq.items.${key}.a`)}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}

function ScopeList({
  title,
  icon,
  items,
}: {
  title: string;
  icon: "check" | "dot" | "minus";
  items: string[];
}) {
  return (
    <div>
      <h3 className="font-semibold tracking-tight">{title}</h3>
      <ul className="mt-4 space-y-2 text-sm">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            {icon === "check" && (
              <FiCheck
                aria-hidden
                className="mt-[3px] h-3.5 w-3.5 shrink-0 text-accent"
              />
            )}
            {icon === "minus" && (
              <FiMinus
                aria-hidden
                className="mt-[3px] h-3.5 w-3.5 shrink-0 text-muted-foreground"
              />
            )}
            {icon === "dot" && (
              <span
                aria-hidden
                className="mx-[5px] mt-[0.55em] h-1 w-1 shrink-0 rounded-full bg-foreground/60"
              />
            )}
            <span className={cn(icon === "minus" && "text-muted-foreground")}>
              {item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
