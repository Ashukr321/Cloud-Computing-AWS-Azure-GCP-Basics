import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Faq } from "@/components/faq";
import { Markdown } from "@/components/markdown";
import {
    assetUrl,
    getAdjacent,
    getAllDocs,
    getDoc,
    humanize,
} from "@/lib/content";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
    return getAllDocs().map((d) => ({ slug: d.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const doc = getDoc((await params).slug.join("/"));
    if (!doc) return {};
    const title =
        doc.title === doc.categoryTitle
            ? doc.title
            : `${doc.title} — ${doc.categoryTitle}`;
    const url = `/docs/${doc.slug}`;
    const description =
        doc.description || `${doc.title} notes in ${doc.categoryTitle}.`;
    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            type: "article",
            title,
            description,
            url,
            siteName: site.name,
        },
    };
}

const caption = (p: string) =>
    humanize(
        p
            .split("/")
            .pop()!
            .replace(/\.[^.]+$/, ""),
    );

export default async function DocPage({ params }: Props) {
    const doc = getDoc((await params).slug.join("/"));
    if (!doc) notFound();
    const { prev, next } = getAdjacent(doc.slug);
    const empty =
        !doc.body &&
        !doc.images.length &&
        !doc.visualizations.length &&
        !doc.faq.length;

    return (
        <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <nav
                aria-label="Breadcrumb"
                className="flex flex-wrap items-center gap-1 text-sm text-zinc-500"
            >
                <Link
                    href="/"
                    className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                    {site.name}
                </Link>
                <ChevronRight className="size-3.5" />
                <Link
                    href={`/#${doc.category}`}
                    className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                    {doc.categoryTitle}
                </Link>
                {doc.group && (
                    <>
                        <ChevronRight className="size-3.5" />
                        <span>{doc.group}</span>
                    </>
                )}
                <ChevronRight className="size-3.5" />
                <span className="text-zinc-900 dark:text-zinc-100">
                    {doc.title}
                </span>
            </nav>

            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                {doc.title}
            </h1>

            <div className="prose prose-zinc dark:prose-invert prose-headings:scroll-mt-20 prose-a:text-accent-strong prose-img:rounded-lg prose-img:border prose-img:border-zinc-200 dark:prose-a:text-accent dark:prose-img:border-zinc-800 prose-pre:overflow-x-auto mt-6 max-w-none">
                {empty ? (
                    <p className="text-zinc-500 italic">
                        This topic is still being written.
                    </p>
                ) : (
                    <Markdown>{doc.body}</Markdown>
                )}

                {doc.images.map((img) => (
                    <figure key={img}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={assetUrl(img)}
                            alt={caption(img)}
                            loading="lazy"
                            decoding="async"
                        />
                        <figcaption>{caption(img)}</figcaption>
                    </figure>
                ))}
            </div>

            {doc.faq.length > 0 && (
                <Faq
                    items={doc.faq.map((q) => ({
                        question: q.question,
                        answer: q.answer ? (
                            <Markdown>{q.answer}</Markdown>
                        ) : (
                            <p className="text-zinc-500 italic">
                                Answer coming soon.
                            </p>
                        ),
                    }))}
                />
            )}

            {doc.visualizations.map((v) => (
                <section key={v} className="mt-8">
                    <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium">{caption(v)}</span>
                        <a
                            href={assetUrl(v)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-accent-strong dark:text-accent inline-flex items-center gap-1 hover:underline"
                        >
                            Open full screen{" "}
                            <ExternalLink className="size-3.5" />
                        </a>
                    </div>
                    <iframe
                        src={assetUrl(v)}
                        title={caption(v)}
                        sandbox="allow-scripts"
                        loading="lazy"
                        className="h-[70vh] w-full rounded-lg border border-zinc-200 bg-white dark:border-zinc-800"
                    />
                </section>
            ))}

            <nav className="mt-12 grid grid-cols-1 gap-4 border-t border-zinc-200 pt-6 sm:grid-cols-2 dark:border-zinc-800">
                {prev ? (
                    <Link
                        href={`/docs/${prev.slug}`}
                        className="group rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                    >
                        <span className="flex items-center gap-1 text-xs text-zinc-500">
                            <ChevronLeft className="size-3.5" /> Previous
                        </span>
                        <span className="mt-1 block font-medium">
                            {prev.title}
                        </span>
                    </Link>
                ) : (
                    <span />
                )}
                {next && (
                    <Link
                        href={`/docs/${next.slug}`}
                        className="rounded-lg border border-zinc-200 p-4 text-right hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
                    >
                        <span className="flex items-center justify-end gap-1 text-xs text-zinc-500">
                            Next <ChevronRight className="size-3.5" />
                        </span>
                        <span className="mt-1 block font-medium">
                            {next.title}
                        </span>
                    </Link>
                )}
            </nav>
        </article>
    );
}
