import * as React from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronsUpDown, Search } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface SearchableOption {
    value: string;
    label: string;
    keywords?: string;
}

interface SearchableSelectProps {
    options: SearchableOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    className?: string;
    disabled?: boolean;
}

export function SearchableSelect({
    options,
    value,
    onChange,
    placeholder = 'Pilih...',
    searchPlaceholder = 'Cari...',
    emptyText = 'Tidak ada hasil.',
    className,
    disabled = false,
}: SearchableSelectProps) {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [activeIndex, setActiveIndex] = React.useState(0);
    const [rect, setRect] = React.useState<DOMRect | null>(null);

    const triggerRef = React.useRef<HTMLButtonElement>(null);
    const panelRef = React.useRef<HTMLDivElement>(null);
    const inputRef = React.useRef<HTMLInputElement>(null);

    const selected = options.find((option) => option.value === value);

    const filtered = React.useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return options;

        return options.filter((option) => `${option.label} ${option.keywords ?? ''}`.toLowerCase().includes(term));
    }, [options, query]);

    const active = Math.min(activeIndex, Math.max(filtered.length - 1, 0));

    const openPanel = () => {
        const trigger = triggerRef.current;
        if (!trigger) return;

        setRect(trigger.getBoundingClientRect());
        setQuery('');
        setActiveIndex(0);
        setOpen(true);
        window.setTimeout(() => inputRef.current?.focus(), 0);
    };

    const closePanel = () => {
        setOpen(false);
        setQuery('');
    };

    React.useEffect(() => {
        if (!open) return;

        const reposition = () => setRect(triggerRef.current?.getBoundingClientRect() ?? null);

        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (!panelRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
                setOpen(false);
                setQuery('');
            }
        };

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                setQuery('');
            }
        };

        window.addEventListener('resize', reposition);
        window.addEventListener('scroll', reposition, true);
        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleEscape);

        return () => {
            window.removeEventListener('resize', reposition);
            window.removeEventListener('scroll', reposition, true);
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const select = (option: SearchableOption) => {
        onChange(option.value);
        closePanel();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveIndex(Math.min(active + 1, filtered.length - 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveIndex(Math.max(active - 1, 0));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const option = filtered[active];
            if (option) select(option);
        }
    };

    const width = rect ? Math.max(rect.width, 280) : 280;
    const openUp = rect ? window.innerHeight - rect.bottom < 280 && rect.top > 280 : false;
    const left = rect ? Math.min(rect.left, window.innerWidth - width - 8) : 0;

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                onClick={() => (open ? closePanel() : openPanel())}
                className={cn(
                    'flex h-8 w-full min-w-24 items-center justify-between gap-2 rounded-md border border-input bg-card px-2 text-left text-sm shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
                    className,
                )}
            >
                <span className={cn('truncate', !selected && 'text-muted-foreground')}>
                    {selected?.label ?? placeholder}
                </span>
                <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
            </button>

            {open &&
                rect &&
                createPortal(
                    <div
                        ref={panelRef}
                        style={{
                            position: 'fixed',
                            top: openUp ? rect.top - 4 : rect.bottom + 4,
                            left,
                            width,
                            transform: openUp ? 'translateY(-100%)' : undefined,
                            zIndex: 60,
                        }}
                        className="pointer-events-auto overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg transition-colors focus-within:border-primary"
                    >
                        <div className="flex items-center border-b px-2.5">
                            <Search className="mr-2 size-4 shrink-0 opacity-50" />
                            <input
                                ref={inputRef}
                                value={query}
                                onChange={(event) => {
                                    setQuery(event.target.value);
                                    setActiveIndex(0);
                                }}
                                onKeyDown={handleKeyDown}
                                placeholder={searchPlaceholder}
                                className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                            />
                        </div>
                        <div className="max-h-60 overflow-y-auto p-1" role="listbox">
                            {filtered.length === 0 ? (
                                <p className="py-6 text-center text-sm text-muted-foreground">{emptyText}</p>
                            ) : (
                                filtered.map((option, index) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        role="option"
                                        aria-selected={option.value === value}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => select(option)}
                                        className={cn(
                                            'flex w-full items-center gap-2 rounded-sm px-2 py-2 text-left text-sm outline-none',
                                            index === active && 'bg-accent text-accent-foreground',
                                        )}
                                    >
                                        <Check
                                            className={cn(
                                                'size-4 shrink-0',
                                                option.value === value ? 'opacity-100' : 'opacity-0',
                                            )}
                                        />
                                        <span className="truncate">{option.label}</span>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    );
}
