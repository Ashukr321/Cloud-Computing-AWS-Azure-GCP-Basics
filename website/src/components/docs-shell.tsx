"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Cloud, Moon, PanelLeft, Search, Sun, X } from "lucide-react";
import type { NavCategory } from "@/lib/nav";
import { Sidebar } from "./sidebar";
import { SearchDialog } from "./search-dialog";
import { ZoomControls } from "./zoom-controls";

const noopSubscribe = () => () => {};
const getModKey = () =>
    /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

const isTyping = (t: EventTarget | null) =>
    t instanceof HTMLElement &&
    (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

function Brand({ name }: { name: string }) {
    return (
        <Link
            href="/"
            className="flex h-14 shrink-0 items-center gap-2 border-b border-zinc-200 px-4 font-semibold dark:border-zinc-800"
        >
            <Cloud className="text-accent size-5" aria-hidden />
            <span className="truncate">{name}</span>
        </Link>
    );
}

export function DocsShell({
    nav,
    siteName,
    children,
}: {
    nav: NavCategory[];
    siteName: string;
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [desktopOpen, setDesktopOpen] = useState(true);
    // The drawer is open only on the page it was opened on, so navigating closes it.
    const [drawerOpenedAt, setDrawerOpenedAt] = useState<string | null>(null);
    const drawerOpen = drawerOpenedAt === pathname;
    const [searchOpen, setSearchOpen] = useState(false);
    const modKey = useSyncExternalStore(noopSubscribe, getModKey, () => "Ctrl");

    const toggleSidebar = useCallback(() => {
        if (window.matchMedia("(min-width: 1024px)").matches)
            setDesktopOpen((o) => !o);
        else setDrawerOpenedAt((at) => (at === pathname ? null : pathname));
    }, [pathname]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.code === "KeyK") {
                e.preventDefault();
                setSearchOpen((o) => !o);
            } else if (mod && e.code === "KeyB") {
                e.preventDefault();
                toggleSidebar();
            } else if (e.key === "Escape") {
                setDrawerOpenedAt(null);
            } else if (
                !mod &&
                !e.altKey &&
                e.code === "Slash" &&
                !isTyping(e.target)
            ) {
                e.preventDefault();
                if (e.shiftKey) toggleSidebar();
                else setSearchOpen(true);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggleSidebar]);

    const closeDrawer = () => setDrawerOpenedAt(null);

    return (
        <div className="flex min-h-dvh">
            {/* desktop sidebar: width animates, inner wrapper keeps its width so nothing reflows */}
            <aside
                aria-label="Topics"
                className={`sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-zinc-200 bg-zinc-50 transition-[width,visibility] duration-300 ease-in-out lg:block dark:border-zinc-800 dark:bg-zinc-950 ${
                    desktopOpen ? "visible w-64" : "invisible w-0 border-r-0"
                }`}
            >
                <div className="flex h-full w-64 flex-col">
                    <Brand name={siteName} />
                    <Sidebar nav={nav} />
                </div>
            </aside>

            {/* mobile drawer */}
            <div
                className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${drawerOpen ? "visible" : "invisible"}`}
                inert={!drawerOpen}
            >
                <div
                    className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
                    onClick={closeDrawer}
                    aria-hidden
                />
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Topics"
                    className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-zinc-50 shadow-xl transition-transform duration-300 dark:bg-zinc-950 ${
                        drawerOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
                >
                    <div className="relative">
                        <Brand name={siteName} />
                        <button
                            type="button"
                            onClick={closeDrawer}
                            aria-label="Close menu"
                            className="absolute top-3 right-3 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                    <Sidebar nav={nav} onPick={closeDrawer} />
                </div>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/80 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Toggle sidebar"
                        title={`Toggle sidebar (${modKey}+B)`}
                        className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                        <PanelLeft className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="flex w-full max-w-xs items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-500 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                    >
                        <Search className="size-4 shrink-0" />
                        <span className="truncate">Search topics…</span>
                        <kbd className="ml-auto hidden shrink-0 rounded border border-zinc-200 px-1.5 font-mono text-[11px] sm:inline dark:border-zinc-700">
                            {modKey} K
                        </kbd>
                    </button>
                    <ZoomControls />
                    <button
                        type="button"
                        aria-label="Toggle theme"
                        onClick={() => {
                            const dark =
                                document.documentElement.classList.toggle(
                                    "dark",
                                );
                            try {
                                localStorage.setItem(
                                    "theme",
                                    dark ? "dark" : "light",
                                );
                            } catch {}
                        }}
                        className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                        <Sun className="hidden size-4 dark:block" />
                        <Moon className="size-4 dark:hidden" />
                    </button>
                </header>
                <main className="flex-1 [zoom:var(--zoom,100%)] wrap-break-word">
                    {children}
                </main>
            </div>

            <SearchDialog
                nav={nav}
                open={searchOpen}
                onOpenChange={setSearchOpen}
            />
        </div>
    );
}
