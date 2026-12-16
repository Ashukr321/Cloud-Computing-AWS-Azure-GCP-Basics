import Link from "next/link";
import { ArrowRight, GraduationCap } from "lucide-react";
import { getAllDocs, getCategories, type Category } from "@/lib/content";
import { site } from "@/lib/site";

const FEATURED = "fundamental-of-cloud";

function DocLinks({
    category,
    className = "",
}: {
    category: Category;
    className?: string;
}) {
    return (
        <ul className={`mt-3 space-y-1.5 text-sm ${className}`}>
            {category.docs.map((d) => (
                <li key={d.slug}>
                    <Link
                        href={`/docs/${d.slug}`}
                        className="hover:text-accent-strong dark:hover:text-accent text-zinc-600 dark:text-zinc-400"
                    >
                        {d.title}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

export default function Home() {
    const categories = getCategories();
    const docs = getAllDocs();
    const featured = categories.find((c) => c.slug === FEATURED);
    const rest = categories.filter((c) => c !== featured);
    return (
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-8 sm:py-16">
            <section>
                <span className="inline-flex rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                    {docs.length} topics · {categories.length} categories
                </span>
                <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
                    {site.name}
                </h1>
                <p className="mt-4 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
                    {site.description}
                </p>
                {docs[0] && (
                    <Link
                        href={`/docs/${docs[0].slug}`}
                        className="mt-6 inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                    >
                        Start reading <ArrowRight className="size-4" />
                    </Link>
                )}
            </section>

            {featured && (
                <section
                    id={featured.slug}
                    className="border-accent/40 bg-accent/5 dark:bg-accent/[0.06] mt-12 scroll-mt-20 rounded-xl border p-6"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <span className="text-accent-strong dark:text-accent inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase">
                                <GraduationCap className="size-4" /> Start here
                            </span>
                            <h2 className="mt-2 text-xl font-semibold">
                                {featured.title}
                            </h2>
                            <p className="mt-1 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
                                What the cloud is, how it works and how to
                                choose and secure it, before any specific
                                provider.
                            </p>
                        </div>
                        <Link
                            href={`/docs/${featured.docs[0].slug}`}
                            className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500"
                        >
                            Begin the fundamentals{" "}
                            <ArrowRight className="size-4" />
                        </Link>
                    </div>
                    <DocLinks
                        category={featured}
                        className="sm:columns-2 sm:gap-8 [&>li]:break-inside-avoid"
                    />
                </section>
            )}

            <section className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((c) => (
                    <div
                        key={c.slug}
                        id={c.slug}
                        className="scroll-mt-20 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800 dark:bg-zinc-900/40"
                    >
                        <h2 className="font-semibold">{c.title}</h2>
                        <DocLinks category={c} />
                    </div>
                ))}
            </section>
        </div>
    );
}
