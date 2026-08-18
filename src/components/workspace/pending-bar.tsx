"use client";

import type { AgentTool, Job, Locale } from "@/lib/types";
import { t } from "@/lib/i18n";

export function PendingBar({
  jobs,
  queued,
  locale,
  onApprove,
  onReject,
}: {
  jobs: Job[];
  queued: AgentTool[];
  locale: Locale;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  if (jobs.length === 0 && queued.length === 0) return null;
  const copy = (key: Parameters<typeof t>[1]) => t(locale, key);

  return (
    <div className="mx-4 mb-2 space-y-2 rounded-[22px] border border-[#ffd60a]/25 bg-[#1c1c1e] p-3">
      {jobs.map((job) => (
        <div key={job.id} className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#ffd60a]">{copy("needsYou")}</div>
            <div className="mt-1 text-[15px] leading-snug">{job.ask || job.task}</div>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => onApprove(job.id)}
              className="rounded-full bg-[#30d158] px-3 py-1.5 text-[13px] font-semibold text-black"
            >
              {copy("approve")}
            </button>
            <button
              type="button"
              onClick={() => onReject(job.id)}
              className="rounded-full bg-white/10 px-3 py-1.5 text-[13px] font-semibold"
            >
              {copy("reject")}
            </button>
          </div>
        </div>
      ))}
      {queued.map((item) =>
        item.url ? (
          <a
            key={`${item.label}-${item.url}`}
            href={item.url}
            className="block rounded-full bg-white/10 px-3 py-2 text-center text-[13px] font-semibold"
          >
            {item.label || copy("pendingNext")}
          </a>
        ) : null,
      )}
    </div>
  );
}
