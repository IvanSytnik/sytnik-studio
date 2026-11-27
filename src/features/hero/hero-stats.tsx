import { getTranslations } from "next-intl/server";

import { getProjectStats } from "@/features/projects/queries";

/**
 * Proof points under the CTAs. Every number is computed from the project
 * registry, so the hero can never claim more than the portfolio shows.
 *
 * Rendered as one ruled strip (a <dl>) rather than floating cards: it reads
 * as facts, not as decoration.
 */
export async function HeroStats() {
  const t = await getTranslations("hero.stats");
  const { total, live, ai } = getProjectStats();

  const items = [
    { value: total, label: t("projects", { count: total }) },
    { value: live, label: t("live", { count: live }) },
    { value: ai, label: t("ai", { count: ai }) },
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
          <dd className="order-1 text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
