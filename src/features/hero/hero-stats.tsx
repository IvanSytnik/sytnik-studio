import { getTranslations } from "next-intl/server";

import { getProjectStats } from "@/features/projects/queries";
import { brand } from "@/lib/brand";

/**
 * Proof points under the CTAs. The AI count is computed from the project
 * registry, so it can never claim more than the portfolio shows; client
 * countries and reply time come from `brand.proof`.
 *
 * Rendered as one ruled strip (a <dl>) rather than floating cards: it reads
 * as facts, not as decoration.
 */
export async function HeroStats() {
  const t = await getTranslations("hero.stats");
  const { ai } = getProjectStats();
  const countries = brand.proof.clientCountries.length;
  const hours = brand.proof.maxReplyHours;

  const items = [
    { value: countries, label: t("countries", { count: countries }) },
    { value: ai, label: t("ai", { count: ai }) },
    { value: t("replyValue", { hours }), label: t("reply") },
  ];

  return (
    <dl className="grid grid-cols-3 divide-x divide-border">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col gap-1 px-3 py-1 first:pl-0 sm:px-5 sm:first:pl-0"
        >
          <dt className="order-2 text-xs leading-snug text-muted-foreground sm:text-sm">
            {item.label}
          </dt>
          <dd className="order-1 whitespace-nowrap text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
