"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

export function Faq({
    items,
}: {
    items: { question: string; answer: React.ReactNode }[];
}) {
    const [open, setOpen] = useState<Set<number>>(new Set());
    const baseId = useId();
    const allOpen = open.size === items.length;
    const toggle = (i: number) =>
        setOpen((s) => {
            const next = new Set(s);
            if (!next.delete(i)) next.add(i);
            return next;
        });

    return (
        <section className="mt-12" aria-labelledby={`${baseId}-title`}>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
                <h2
                    id={`${baseId}-title`}
                    className="text-2xl font-bold tracking-tight"
                >
                    Interview Questions
                    <span className="ml-2 align-middle text-sm font-normal text-zinc-500">
                        {items.length}
                    </span>
                </h2>
                <button
                    type="button"
                    onClick={() =>
                        setOpen(
                            allOpen
                                ? new Set()
                                : new Set(items.map((_, i) => i)),
                        )
                    }
                    className="text-accent-strong dark:text-accent shrink-0 text-sm hover:underline"
                >
                    {allOpen ? "Collapse all" : "Expand all"}
                </button>
            </div>
            <ol className="divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {items.map((item, i) => {
                    const isOpen = open.has(i);
                    const panelId = `${baseId}-a${i}`;
                    return (
                        <li key={i}>
                            <h3>
                                <button
                                    type="button"
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    onClick={() => toggle(i)}
                                    className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/60 ${
                                        isOpen
                                            ? "bg-zinc-50 dark:bg-zinc-900/60"
                                            : ""
                                    }`}
                                >
                                    <span className="bg-accent/15 text-accent-strong dark:text-accent mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums">
                                        {i + 1}
                                    </span>
                                    <span className="flex-1 font-medium">
                                        {item.question}
                                    </span>
                                    <ChevronDown
                                        className={`mt-0.5 size-5 shrink-0 text-zinc-400 transition-transform duration-300 ease-in-out ${
                                            isOpen ? "rotate-180" : ""
                                        }`}
                                    />
                                </button>
                            </h3>
                            <div
                                id={panelId}
                                role="region"
                                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                                    isOpen
                                        ? "grid-rows-[1fr] opacity-100"
                                        : "grid-rows-[0fr] opacity-0"
                                }`}
                                inert={!isOpen}
                            >
                                <div className="overflow-hidden">
                                    <div className="prose prose-zinc dark:prose-invert prose-p:my-2 prose-ul:my-2 max-w-none px-4 pt-1 pb-4 pl-13">
                                        {item.answer}
                                    </div>
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </section>
    );
}
