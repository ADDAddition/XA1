"use client";

import type { Locale, QueuedAction } from "@/lib/types";
import { t } from "@/lib/i18n";

export function PendingBar({
  queue,
  locale,
}: {
  queue: QueuedAction[];
  locale: Locale;
}) {
  if (queue.length === 0) return null;
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <div className="mx-4 mb-2 rounded-[22px] border border-[#30d158]/30 bg-[#1c1c1e] p-3">
      <div className="text-[11px] uppercase tracking-[0.14em] text-[#30d158]">{copy("agentLeads")}</div>
      <p className="mt-1 text-[15px] leading-snug text-white/80">
        {queue[0].label || copy("pendingNext")}
      </p>
    </div>
  );
}
