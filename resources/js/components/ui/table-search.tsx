import { router } from '@inertiajs/react';
import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export function TableSearch({ placeholder = 'Cari data...' }: { placeholder?: string }) {
    const [value, setValue] = useState(() => new URLSearchParams(window.location.search).get('q') ?? '');
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        // Keep the field in sync when another control navigates with a new query string.
        const next = new URLSearchParams(window.location.search).get('q') ?? '';
        setValue((current) => (current === next ? current : next));

        return () => {
            if (timer.current) clearTimeout(timer.current);
        };
    }, []);

    const search = (next: string) => {
        setValue(next);

        if (timer.current) clearTimeout(timer.current);

        timer.current = setTimeout(() => {
            const params: Record<string, string> = {};

            new URLSearchParams(window.location.search).forEach((paramValue, key) => {
                if (key !== 'page' && key !== 'q') params[key] = paramValue;
            });

            if (next.trim()) params.q = next.trim();

            router.get(window.location.pathname, params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        }, 300);
    };

    return (
        <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
                type="search"
                value={value}
                onChange={(event) => search(event.target.value)}
                placeholder={placeholder}
                className="h-9 w-full rounded-md border border-input bg-card pl-8 pr-8 text-sm shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => search('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                    aria-label="Hapus pencarian"
                >
                    <X className="size-4" />
                </button>
            )}
        </div>
    );
}
