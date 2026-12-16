"use client";

import { useSyncExternalStore } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { DEFAULT_ZOOM, MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from "@/lib/zoom";

const subscribe = (onChange: () => void) => {
    window.addEventListener("zoomchange", onChange);
    return () => window.removeEventListener("zoomchange", onChange);
};

// --zoom on <html> is the source of truth; the root layout script restores it before paint.
const getZoom = () =>
    parseInt(document.documentElement.style.getPropertyValue("--zoom")) ||
    DEFAULT_ZOOM;

function setZoom(value: number) {
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
    document.documentElement.style.setProperty("--zoom", `${zoom}%`);
    try {
        localStorage.setItem("zoom", String(zoom));
    } catch {}
    window.dispatchEvent(new Event("zoomchange"));
}

const buttonClass =
    "rounded-[5px] p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-strong dark:hover:bg-zinc-800 dark:hover:text-zinc-100 dark:focus-visible:outline-accent";

export function ZoomControls() {
    const zoom = useSyncExternalStore(subscribe, getZoom, () => DEFAULT_ZOOM);

    return (
        <div
            role="group"
            aria-label="Page zoom"
            className="ml-auto flex shrink-0 items-center rounded-md border border-zinc-200 max-[375px]:hidden dark:border-zinc-800"
        >
            <button
                type="button"
                aria-label="Zoom out"
                title="Zoom out"
                onClick={() => setZoom(zoom - ZOOM_STEP)}
                className={buttonClass}
            >
                <ZoomOut className="size-4" />
            </button>
            {/* sr-only rather than hidden, so small screens still announce changes */}
            <output className="w-11 text-center text-xs text-zinc-600 tabular-nums max-sm:sr-only dark:text-zinc-400">
                {zoom}%
            </output>
            <button
                type="button"
                aria-label="Zoom in"
                title="Zoom in"
                onClick={() => setZoom(zoom + ZOOM_STEP)}
                className={buttonClass}
            >
                <ZoomIn className="size-4" />
            </button>
            <button
                type="button"
                aria-label="Reset zoom"
                title="Reset zoom"
                onClick={() => setZoom(DEFAULT_ZOOM)}
                className={buttonClass}
            >
                <RotateCcw className="size-4" />
            </button>
        </div>
    );
}
