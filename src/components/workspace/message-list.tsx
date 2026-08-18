"use client";

import type { Message } from "@/lib/types";

export function MessageList({ messages, empty }: { messages: Message[]; empty: string }) {
  if (messages.length === 0) {
    return <div className="px-6 py-16 text-center text-sm text-white/40">{empty}</div>;
  }

  return (
    <div className="space-y-3 px-4 py-4">
      {messages.map((message) => {
        const mine = message.role === "user";
        return (
          <div
            key={message.id}
            className={`flex ${mine ? "justify-end" : "justify-start"} rise-card`}
          >
            <div
              className={`max-w-[86%] rounded-[22px] px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                mine ? "bg-[#0a84ff] text-white" : "bg-[#1c1c1e] text-white"
              }`}
            >
              {message.model && !mine ? (
                <div className="mb-1 text-[10px] uppercase tracking-[0.16em] text-white/35">
                  {message.model}
                </div>
              ) : null}
              {message.text}
              {message.media ? (
                message.media.kind === "video" ? (
                  <video
                    src={message.media.url}
                    controls
                    playsInline
                    className="mt-2 w-full rounded-2xl"
                  />
                ) : (
                  <img src={message.media.url} alt="" className="mt-2 w-full rounded-2xl" />
                )
              ) : null}
              {message.tools?.length ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {message.tools.map((tool) =>
                    tool.url ? (
                      <a
                        key={`${message.id}-${tool.label}`}
                        href={tool.url}
                        className="rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {tool.label}
                      </a>
                    ) : (
                      <span
                        key={`${message.id}-${tool.label}`}
                        className="rounded-full bg-white/8 px-2.5 py-1 text-[11px] text-white/70"
                      >
                        {tool.label}
                      </span>
                    ),
                  )}
                </div>
              ) : null}
              {message.openUrl ? (
                <a
                  href={message.openUrl}
                  className="mt-2 block rounded-full bg-white/15 px-3 py-1.5 text-center text-xs font-semibold"
                >
                  {message.openLabel ?? "Open"}
                </a>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
