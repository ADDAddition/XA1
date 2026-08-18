"use client";

import type { ChatStarter } from "@/lib/starters";
import type { Message } from "@/lib/types";

export function MessageList({
  messages,
  empty,
  starters,
  onStarter,
}: {
  messages: Message[];
  empty: string;
  starters?: ChatStarter[];
  onStarter?: (text: string) => void;
}) {
  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
        <div className="mb-5 text-[15px] font-medium text-white/55">{empty}</div>
        {starters && onStarter ? (
          <div className="flex flex-wrap justify-center gap-2">
            {starters.map((starter) => (
              <button
                key={starter.text}
                type="button"
                onClick={() => onStarter(starter.text)}
                className="chip"
              >
                {starter.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-2 px-4 py-4">
      {messages.map((message) => {
        const mine = message.role === "user";
        return (
          <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[84%] px-3.5 py-2.5 text-[17px] leading-snug whitespace-pre-wrap ${
                mine
                  ? "rounded-[20px] rounded-br-md bg-[#0a84ff] text-white"
                  : "rounded-[20px] rounded-bl-md bg-[#1c1c1e] text-white"
              }`}
            >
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
              {message.openUrl ? (
                <a
                  href={message.openUrl}
                  className="mt-2 block rounded-full bg-white/15 px-3 py-1.5 text-center text-[13px] font-semibold"
                >
                  {message.openLabel ?? "Open"}
                </a>
              ) : null}
              {message.queued?.map((item) =>
                item.url ? (
                  <a
                    key={`${message.id}-${item.label}`}
                    href={item.url}
                    className="mt-1.5 block rounded-full bg-white/10 px-3 py-1.5 text-center text-[13px] font-semibold"
                  >
                    {item.label}
                  </a>
                ) : null,
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
