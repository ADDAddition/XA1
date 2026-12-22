"use client";

import { Fragment, useState, type ReactNode } from "react";
import { parseInline, parseMarkdown, type MdInline } from "@/lib/markdown";

function Inline({ nodes }: { nodes: MdInline[] }): ReactNode {
  return nodes.map((n, i) => {
    switch (n.type) {
      case "text":
        return <Fragment key={i}>{n.text}</Fragment>;
      case "br":
        return <br key={i} />;
      case "strong":
        return (
          <strong key={i} className="font-semibold text-white">
            <Inline nodes={n.children} />
          </strong>
        );
      case "em":
        return (
          <em key={i}>
            <Inline nodes={n.children} />
          </em>
        );
      case "code":
        return (
          <code key={i} className="rounded-md border border-white/[0.08] bg-white/[0.06] px-1.5 py-0.5 font-mono text-[0.88em] text-white/90">
            {n.text}
          </code>
        );
      case "link":
        return (
          <a
            key={i}
            href={n.href}
            target="_blank"
            rel="noopener noreferrer"
            className="break-words text-[#8fb8ff] underline decoration-[#8fb8ff]/35 underline-offset-[3px] hover:decoration-[#8fb8ff]"
          >
            <Inline nodes={n.children} />
          </a>
        );
      default:
        return null;
    }
  });
}

function CodeBlock({ code, lang, fr }: { code: string; lang: string; fr: boolean }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  }
  return (
    <div className="my-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#0a0a0d]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5 text-[11px] text-white/45">
        <span className="font-mono">{lang || "code"}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="rounded-md px-2 py-0.5 text-[11px] text-white/60 transition hover:bg-white/[0.06] hover:text-white"
        >
          {copied ? (fr ? "Copié ✓" : "Copied ✓") : fr ? "Copier" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[13px] leading-relaxed text-white/90">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function Markdown({ text, fr }: { text: string; fr: boolean }) {
  const blocks = parseMarkdown(text);
  return (
    <div className="md-body space-y-2.5 break-words text-[15.5px] leading-[1.6] text-white/[0.92]">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "heading": {
            const size = b.level <= 1 ? "text-[18px]" : b.level === 2 ? "text-[17px]" : "text-[16px]";
            return (
              <div key={i} className={`${size} mt-1 font-semibold tracking-tight text-white`}>
                <Inline nodes={parseInline(b.text)} />
              </div>
            );
          }
          case "paragraph":
            return (
              <p key={i}>
                <Inline nodes={parseInline(b.text)} />
              </p>
            );
          case "code":
            return <CodeBlock key={i} code={b.code} lang={b.lang} fr={fr} />;
          case "list":
            return b.ordered ? (
              <ol key={i} className="list-decimal space-y-1 pl-5 marker:text-white/40">
                {b.items.map((it, j) => (
                  <li key={j} className="pl-0.5">
                    <Inline nodes={parseInline(it)} />
                  </li>
                ))}
              </ol>
            ) : (
              <ul key={i} className="list-disc space-y-1 pl-5 marker:text-white/40">
                {b.items.map((it, j) => (
                  <li key={j} className="pl-0.5">
                    <Inline nodes={parseInline(it)} />
                  </li>
                ))}
              </ul>
            );
          case "quote":
            return (
              <blockquote key={i} className="border-l-2 border-white/20 pl-3 text-white/70">
                <Inline nodes={parseInline(b.lines.join("\n"))} />
              </blockquote>
            );
          case "table":
            return (
              <div key={i} className="my-1 overflow-x-auto rounded-xl border border-white/[0.08]">
                <table className="w-full border-collapse text-[14px]">
                  <thead>
                    <tr className="bg-white/[0.04]">
                      {b.header.map((h, j) => (
                        <th key={j} className="border-b border-white/[0.08] px-3 py-2 text-left font-semibold text-white/90">
                          <Inline nodes={parseInline(h)} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-b border-white/[0.05] last:border-0">
                        {row.map((c, j) => (
                          <td key={j} className="px-3 py-2 align-top text-white/80">
                            <Inline nodes={parseInline(c)} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "hr":
            return <hr key={i} className="border-white/[0.08]" />;
          default:
            return null;
        }
      })}
    </div>
  );
}
