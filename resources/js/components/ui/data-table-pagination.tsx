import { router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

export interface Paginator<T = unknown> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

interface DataTablePaginationProps {
    paginator: Paginator;
    baseUrl: string;
    filters?: Record<string, unknown>;
    pageSizes?: number[];
}

function pageItems(current: number, last: number): (number | '...')[] {
    const pages = new Set<number>();
    for (let page = current - 2; page <= current + 2; page += 1) {
        if (page >= 1 && page <= last) pages.add(page);
    }
    pages.add(1);
    pages.add(last);

    const sorted = [...pages].sort((a, b) => a - b);
    const items: (number | '...')[] = [];

    sorted.forEach((page, index) => {
        if (index > 0 && page - sorted[index - 1] > 1) {
            items.push('...');
        }
        items.push(page);
    });

    return items;
}

export function DataTablePagination({
    paginator,
    baseUrl,
    filters = {},
    pageSizes = [10, 20, 50, 100],
}: DataTablePaginationProps) {
    const navigate = (page: number, perPage = paginator.per_page) => {
        // Keep the current search and filter parameters when changing page.
        const params: Record<string, string> = {};

        new URLSearchParams(window.location.search).forEach((value, key) => {
            if (key !== 'page') params[key] = value;
        });

        router.get(
            baseUrl,
            { ...params, ...filters, page, per_page: perPage },
            { preserveState: true, preserveScroll: true },
        );
    };

    const pages = pageItems(paginator.current_page, paginator.last_page);
    const sizes = pageSizes.includes(paginator.per_page)
        ? pageSizes
        : [...pageSizes, paginator.per_page].sort((a, b) => a - b);

    return (
        <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <span>Baris per halaman</span>
                <select
                    value={paginator.per_page}
                    onChange={(event) => navigate(1, Number(event.target.value))}
                    className="h-8 rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                    {sizes.map((size) => (
                        <option key={size} value={size}>
                            {size}
                        </option>
                    ))}
                </select>
                <span className="hidden sm:inline">·</span>
                <span>
                    {paginator.total === 0
                        ? 'Tidak ada data'
                        : `Menampilkan ${paginator.from ?? 0}–${paginator.to ?? 0} dari ${paginator.total} data`}
                </span>
            </div>

            <div className="flex items-center gap-1">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={paginator.current_page <= 1}
                    onClick={() => navigate(1)}
                    title="Halaman pertama"
                    aria-label="Halaman pertama"
                >
                    <ChevronsLeft />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={paginator.current_page <= 1}
                    onClick={() => navigate(paginator.current_page - 1)}
                    title="Halaman sebelumnya"
                    aria-label="Halaman sebelumnya"
                >
                    <ChevronLeft />
                </Button>

                {pages.map((page, index) =>
                    page === '...' ? (
                        <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">
                            …
                        </span>
                    ) : (
                        <Button
                            key={page}
                            type="button"
                            variant={page === paginator.current_page ? 'default' : 'outline'}
                            size="icon"
                            className="size-8 text-xs"
                            onClick={() => navigate(page)}
                            aria-current={page === paginator.current_page ? 'page' : undefined}
                        >
                            {page}
                        </Button>
                    ),
                )}

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={paginator.current_page >= paginator.last_page}
                    onClick={() => navigate(paginator.current_page + 1)}
                    title="Halaman berikutnya"
                    aria-label="Halaman berikutnya"
                >
                    <ChevronRight />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-8"
                    disabled={paginator.current_page >= paginator.last_page}
                    onClick={() => navigate(paginator.last_page)}
                    title="Halaman terakhir"
                    aria-label="Halaman terakhir"
                >
                    <ChevronsRight />
                </Button>
            </div>
        </div>
    );
}
