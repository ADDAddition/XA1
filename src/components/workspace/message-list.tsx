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
          <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[84%] rounded-[22px] px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap ${
                mine ? "bg-[#0a84ff] text-white" : "bg-[#1c1c1e] text-white"
              }`}
            >
              {message.text}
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
