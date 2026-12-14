import fs from "node:fs";
import path from "node:path";

// Notes live in the repo root (one level above website/). Read at build time only:
// every page is prerendered, so the server never touches these files at runtime.
export const CONTENT_ROOT =
    process.env.CONTENT_DIR ??
    path.join(/*turbopackIgnore: true*/ process.cwd(), "..");

const SKIP_DIRS = new Set(["website", "node_modules", ".git", ".claude"]);
export const ASSET_EXT = /\.(svg|png|jpe?g|webp|gif|html)$/i;
const IMAGE_EXT = /\.(svg|png|jpe?g|webp|gif)$/i;
const CATEGORY_DIR = /^\d+[_-]/;
// Repo-relative paths of images that are unrelated to the notes and must not be placed.
export const IGNORED_IMAGES: string[] = [];
// Sidebar/home order (by folder slug) and display names for folders whose name isn't a good title.
const CATEGORY_ORDER = ["fundamental-of-cloud", "aws", "azure", "gcp", "digitalocean", "cloudflare"];
const CATEGORY_TITLES: Record<string, string> = {
    "fundamental-of-cloud": "Fundamentals of Cloud Computing",
    azure: "Microsoft Azure",
    gcp: "Google Cloud (GCP)",
    digitalocean: "DigitalOcean",
    cloudflare: "Cloudflare",
};
const ACRONYMS = new Set(
    "aws api apis cli ec2 s3 iam sns sqs dns vpc gcp xss csrf cors http https url sdk json ssl tls cdn ttl iac".split(
        " ",
    ),
);
const SMALL_WORDS = new Set([
    "and",
    "or",
    "of",
    "on",
    "in",
    "the",
    "to",
    "for",
    "vs",
]);

export type Doc = {
    slug: string;
    /** repo-relative posix path of the .md file, or of the folder for an image-only page */
    file: string;
    title: string;
    description: string;
    body: string;
    category: string;
    categoryTitle: string;
    group?: string;
    /** auto-placed images (repo-relative), not already linked in the body */
    images: string[];
    /** repo-relative .html visualizations */
    visualizations: string[];
    /** "## Interview Questions" section, lifted out of the body: one entry per "### question" */
    faq: QA[];
};

export type QA = { question: string; answer: string };

export type Category = { slug: string; title: string; docs: Doc[] };

type FileEntry = { abs: string; rel: string };

const toPosix = (p: string) => p.split(path.sep).join("/");
const rel = (abs: string) =>
    toPosix(path.relative(/*turbopackIgnore: true*/ CONTENT_ROOT, abs));

export function slugify(name: string): string {
    return name
        .replace(/\.md$/i, "")
        .replace(CATEGORY_DIR, "")
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function humanize(name: string): string {
    return name
        .replace(/\.md$/i, "")
        .replace(CATEGORY_DIR, "")
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map((w, i) => {
            const lower = w.toLowerCase();
            if (ACRONYMS.has(lower)) return lower.toUpperCase();
            if (i > 0 && SMALL_WORDS.has(lower)) return lower;
            return lower[0].toUpperCase() + lower.slice(1);
        })
        .join(" ");
}

const upperAcronyms = (title: string) =>
    title.replace(/\b[A-Za-z0-9]+\b/g, (w) =>
        ACRONYMS.has(w.toLowerCase()) ? w.toUpperCase() : w,
    );

function readDir(dir: string) {
    return fs
        .readdirSync(/*turbopackIgnore: true*/ dir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith(".") && !SKIP_DIRS.has(e.name))
        .sort((a, b) =>
            a.name.localeCompare(b.name, undefined, { numeric: true }),
        );
}

function walkFiles(dir: string, out: FileEntry[] = []): FileEntry[] {
    for (const e of readDir(dir)) {
        const abs = path.join(/*turbopackIgnore: true*/ dir, e.name);
        if (e.isDirectory()) walkFiles(abs, out);
        else out.push({ abs, rel: rel(abs) });
    }
    return out;
}

function describe(body: string): string {
    const blocks = body.split(/\n\s*\n/).map((b) => b.trim());
    const para = blocks.find(
        (b) =>
            b.length > 40 &&
            !/^(#|!\[|```|\||[-*+>] |\d+\. |<|_[^_]+_$)/.test(b),
    );
    if (!para) return "";
    const text = para
        .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[*_`]|\\(?=\S)/g, "")
        .replace(/&lt;/g, "<")
        .replace(/\s+/g, " ")
        .trim();
    if (text.length <= 160) return text;
    return text.slice(0, 157).replace(/\s+\S*$/, "") + "…";
}

function parseMarkdown(raw: string, fallbackTitle: string) {
    const body = raw.replace(/^﻿/, "").replace(/\r\n/g, "\n");
    const m = body.match(/^\s*#\s+(.+?)\s*#*\s*$/m);
    const firstContent = body.trimStart();
    if (m && firstContent.startsWith(m[0].trim()) && m[1].length <= 60) {
        return {
            title: upperAcronyms(m[1]),
            body: body.replace(m[0], "").trim(),
        };
    }
    return { title: fallbackTitle, body: body.trim() };
}

// ---------- link + image resolution ----------

const safeDecode = (s: string) => {
    try {
        return decodeURIComponent(s);
    } catch {
        return s;
    }
};

/** Resolve a markdown-relative URL to a repo-relative path, or null for external/absolute URLs. */
function resolveRel(fromFile: string, url: string): string | null {
    if (/^([a-z]+:|\/\/|#|\/)/i.test(url)) return null;
    const clean = safeDecode(url.split("#")[0].split("?")[0]);
    if (!clean) return null;
    const joined = path.posix.normalize(
        path.posix.join(path.posix.dirname(fromFile), clean),
    );
    return joined.startsWith("..") ? null : joined;
}

export const assetUrl = (repoPath: string) =>
    "/content/" + repoPath.split("/").map(encodeURIComponent).join("/");

const LINK_RE =
    /(!?)\[((?:[^\]\\]|\\.)*)\]\(\s*<?([^)\s>]+(?:\s[^)\s>"]+)*)>?(\s+"[^"]*")?\s*\)/g;
const IMG_TAG_RE = /(<img\b[^>]*?\bsrc=)(["'])([^"']+)\2/gi;

type Site = { docs: Doc[]; categories: Category[]; assets: Set<string> };

function rewriteBody(
    doc: Doc,
    byFile: Map<string, Doc>,
    assets: Set<string>,
    linked: Set<string>,
) {
    const fenced = doc.body.split(/(```[\s\S]*?```)/g);
    doc.body = fenced
        .map((part, i) => {
            if (i % 2 === 1) return part; // inside a code fence
            return part
                .replace(LINK_RE, (whole, bang, text, url, title = "") => {
                    const target = resolveRel(doc.file, url);
                    if (target === null) return whole;
                    if (bang) {
                        if (!assets.has(target)) return whole;
                        linked.add(target);
                        return `![${text}](${assetUrl(target)}${title})`;
                    }
                    const hash = url.includes("#")
                        ? "#" + url.split("#")[1]
                        : "";
                    const note = target.endsWith(".md")
                        ? byFile.get(target)
                        : (byFile.get(target + "/README.md") ??
                          byFile.get(target));
                    if (note) return `[${text}](/docs/${note.slug}${hash})`;
                    if (assets.has(target))
                        return `[${text}](${assetUrl(target)})`;
                    return text; // dead link: plain text instead of a 404
                })
                .replace(IMG_TAG_RE, (whole, pre, q, url) => {
                    const target = resolveRel(doc.file, url);
                    if (target === null || !assets.has(target)) return whole;
                    linked.add(target);
                    return `${pre}${q}${assetUrl(target)}${q}`;
                });
        })
        .join("");
}

const FAQ_HEADING = /^##\s+(?:interview\s+)?(?:questions|faq)\s*$/im;

function extractFaq(doc: Doc) {
    const m = FAQ_HEADING.exec(doc.body);
    if (!m) return;
    const start = m.index;
    const rest = doc.body.slice(start + m[0].length);
    const next = rest.search(/^##\s/m);
    const section = next === -1 ? rest : rest.slice(0, next);
    doc.faq = section
        .split(/^###\s+/m)
        .slice(1)
        .map((chunk) => {
            const nl = chunk.indexOf("\n");
            // headings are markdown-escaped (\*, \-); the question is shown as plain text
            const question = (nl === -1 ? chunk : chunk.slice(0, nl))
                .trim()
                .replace(/\\(?=\S)/g, "")
                .replace(/&lt;/g, "<");
            const answer = nl === -1 ? "" : chunk.slice(nl + 1).trim();
            return { question, answer };
        })
        .filter((q) => q.question);
    doc.body = (
        doc.body.slice(0, start) + (next === -1 ? "" : rest.slice(next))
    ).trim();
}

const words = (name: string) =>
    path.posix
        .basename(name)
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .split(/[^a-z0-9]+|(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/) // "part2" -> part, 2
        .filter(Boolean);

function build(): Site {
    const files = walkFiles(CONTENT_ROOT);
    const assets = new Set(
        files.filter((f) => ASSET_EXT.test(f.rel)).map((f) => f.rel),
    );
    const docs: Doc[] = [];
    const categories: Category[] = [];

    // every top-level folder with notes (aws/, gcp/, …) is a category; its sub-folders are groups
    for (const entry of readDir(CONTENT_ROOT)) {
        if (!entry.isDirectory()) continue;
        const cat: Category = {
            slug: slugify(entry.name),
            title: CATEGORY_TITLES[slugify(entry.name)] ?? humanize(entry.name),
            docs: [],
        };
        categories.push(cat);

        const walk = (dirRel: string, slugParts: string[], group?: string) => {
            const abs = path.join(
                /*turbopackIgnore: true*/ CONTENT_ROOT,
                dirRel,
            );
            const entries = readDir(abs);
            const folderName = path.posix.basename(dirRel);
            const mds = entries.filter(
                (e) => e.isFile() && /\.md$/i.test(e.name),
            );
            const readme = mds.find(
                (e) => e.name.toLowerCase() === "readme.md",
            );
            const ordered = readme
                ? [readme, ...mds.filter((e) => e !== readme)]
                : mds;
            for (const e of ordered) {
                const fileRel = `${dirRel}/${e.name}`;
                const base = e.name.toLowerCase();
                const isFolderDoc =
                    base === "readme.md" || base === "concept.md";
                const fallback = isFolderDoc
                    ? dirRel === entry.name
                        ? cat.title
                        : humanize(folderName)
                    : humanize(e.name);
                const parsed = parseMarkdown(
                    fs.readFileSync(
                        /*turbopackIgnore: true*/ path.join(abs, e.name),
                        "utf8",
                    ),
                    fallback,
                );
                // README/concept pages take their folder's name, not a generic H1 like "Concept"
                const title = isFolderDoc ? fallback : parsed.title;
                const slug = [
                    ...slugParts,
                    ...(base === "readme.md" ? [] : [slugify(e.name)]),
                ].join("/");
                docs.push({
                    slug,
                    file: fileRel,
                    title,
                    description: describe(parsed.body),
                    body: parsed.body,
                    category: cat.slug,
                    categoryTitle: cat.title,
                    group,
                    images: [],
                    faq: [],
                    visualizations:
                        readme === e
                            ? entries
                                  .filter(
                                      (x) =>
                                          x.isFile() && /\.html$/i.test(x.name),
                                  )
                                  .map((x) => `${dirRel}/${x.name}`)
                            : [],
                });
            }
            for (const e of entries.filter((x) => x.isDirectory())) {
                const sub = `${dirRel}/${e.name}`;
                walk(
                    sub,
                    [...slugParts, slugify(e.name)],
                    group ?? humanize(e.name),
                );
            }
        };
        walk(entry.name, [cat.slug]);
    }

    // Root README becomes an "Overview" page at the top of the first category.
    const rootReadme = files.find((f) => f.rel.toLowerCase() === "readme.md");
    if (rootReadme && categories[0]) {
        const parsed = parseMarkdown(
            fs.readFileSync(/*turbopackIgnore: true*/ rootReadme.abs, "utf8"),
            "Overview",
        );
        const overview: Doc = {
            slug: `${categories[0].slug}/overview`,
            file: rootReadme.rel,
            title: "Overview",
            description: describe(parsed.body),
            body: parsed.body,
            category: categories[0].slug,
            categoryTitle: categories[0].title,
            images: [],
            visualizations: [],
            faq: [],
        };
        docs.unshift(overview);
    }

    const byFile = new Map(docs.map((d) => [d.file, d]));
    const linked = new Set<string>();
    for (const d of docs) {
        rewriteBody(d, byFile, assets, linked);
        extractFaq(d);
    }

    // Auto-place images nobody links to.
    const ignored = new Set(IGNORED_IMAGES);
    const images = [...assets].filter(
        (a) => IMAGE_EXT.test(a) && !ignored.has(a),
    );
    const placed = new Set<string>();
    const place = (d: Doc, img: string) => {
        if (!d.images.includes(img) && !d.body.includes(assetUrl(img)))
            d.images.push(img);
        placed.add(img);
    };
    // 1. every word of the image's file name appears in a doc's file name
    for (const img of images) {
        const iw = words(img);
        if (!iw.length || linked.has(img)) continue; // a linked image already has its place
        for (const d of docs) {
            const dw = new Set(words(d.file));
            if (iw.every((w) => dw.has(w))) place(d, img);
        }
    }
    // 2. nearest doc in its folder (README first), else a page of its own, else nearest parent
    const docsInDir = (dir: string) =>
        docs
            .filter(
                (d) =>
                    path.posix.dirname(d.file) === dir &&
                    d.file.endsWith(".md") &&
                    d.file !== rootReadme?.rel,
            )
            .sort(
                (a, b) =>
                    Number(b.file.toLowerCase().endsWith("readme.md")) -
                    Number(a.file.toLowerCase().endsWith("readme.md")),
            );
    for (const img of images) {
        if (linked.has(img) || placed.has(img)) continue;
        const dir = path.posix.dirname(img);
        const here = docsInDir(dir)[0];
        if (here) {
            place(here, img);
            continue;
        }
        const top = dir.split("/")[0];
        const cat = categories.find((c) => slugify(top) === c.slug);
        if (cat && dir !== ".") {
            let page = docs.find((d) => d.file === dir);
            if (!page) {
                const parts = dir.split("/");
                page = {
                    slug: [cat.slug, ...parts.slice(1).map(slugify)].join("/"),
                    file: dir,
                    title: humanize(parts[parts.length - 1]),
                    description: `Diagrams for ${humanize(parts[parts.length - 1])}.`,
                    body: "",
                    category: cat.slug,
                    categoryTitle: cat.title,
                    group: parts.length > 2 ? humanize(parts[1]) : undefined,
                    images: [],
                    visualizations: [],
                    faq: [],
                };
                // keep the page next to its siblings: after the last doc under the same parent folder
                const parent = path.posix.dirname(dir);
                const lastIdx = docs.findLastIndex((d) =>
                    d.file.startsWith(parent + "/"),
                );
                docs.splice(lastIdx + 1, 0, page);
            }
            place(page, img);
            continue;
        }
        for (let p = dir; ; p = path.posix.dirname(p)) {
            const parentDoc =
                p === "."
                    ? docs.find((d) => d.file === rootReadme?.rel)
                    : docsInDir(p)[0];
            if (parentDoc) {
                place(parentDoc, img);
                break;
            }
            if (p === ".") break;
        }
    }

    for (const c of categories)
        c.docs = docs.filter((d) => d.category === c.slug);
    const rank = (c: Category) => {
        const i = CATEGORY_ORDER.indexOf(c.slug);
        return i === -1 ? CATEGORY_ORDER.length : i;
    };
    const nonEmpty = categories
        .filter((c) => c.docs.length)
        .sort((a, b) => rank(a) - rank(b)); // stable: unlisted folders stay alphabetical
    // flat order follows the sidebar
    const ordered = nonEmpty.flatMap((c) => c.docs);
    return { docs: ordered, categories: nonEmpty, assets };
}

let cache: Site | undefined;
const site = () => (cache ??= build());

export const getCategories = () => site().categories;
export const getAllDocs = () => site().docs;
export const getAssets = () => [...site().assets];
export const getDoc = (slug: string) =>
    site().docs.find((d) => d.slug === slug);

export function getAdjacent(slug: string) {
    const docs = site().docs;
    const i = docs.findIndex((d) => d.slug === slug);
    return {
        prev: i > 0 ? docs[i - 1] : undefined,
        next: i >= 0 ? docs[i + 1] : undefined,
    };
}

export const readAsset = (repoPath: string) =>
    fs.readFileSync(
        /*turbopackIgnore: true*/ path.join(
            /*turbopackIgnore: true*/ CONTENT_ROOT,
            repoPath,
        ),
    );
