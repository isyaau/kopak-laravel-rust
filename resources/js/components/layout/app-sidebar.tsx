import { Link, usePage } from '@inertiajs/react';
import { ChevronsLeft, ChevronsRight, ShieldCheck } from 'lucide-react';

import { cn } from '@/lib/utils';
import { navigation } from '@/lib/navigation';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SidebarProps {
    collapsed: boolean;
    onToggle: () => void;
    onNavigate?: () => void;
    className?: string;
}

export function AppSidebar({ collapsed, onToggle, onNavigate, className }: SidebarProps) {
    const { url, props } = usePage();
    const path = url.split('?')[0];
    const shared = props as unknown as { permintaanBelumTuntas?: number };
    const belumTuntas = typeof shared.permintaanBelumTuntas === 'number' ? shared.permintaanBelumTuntas : 0;

    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    'flex h-full flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-300',
                    collapsed ? 'w-[4.5rem]' : 'w-64',
                    className,
                )}
            >
                <div
                    className={cn(
                        'flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-4',
                        collapsed && 'justify-center px-2',
                    )}
                >
                    <img
                        src="/images/kopinka-logo-square.png"
                        alt="Logo KOPINKA"
                        className="size-9 shrink-0 rounded-lg object-cover shadow-sm"
                    />
                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold leading-tight">Koperasi Kopinka</p>
                            <p className="truncate text-[11px] uppercase tracking-wider text-sidebar-muted">
                                Pengadaan ATK
                            </p>
                        </div>
                    )}
                </div>

                <nav className="flex-1 space-y-6 overflow-y-auto px-2.5 py-4">
                    {navigation.map((group) => (
                        <div key={group.label}>
                            {!collapsed && (
                                <p className="mb-2 px-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
                                    {group.label}
                                </p>
                            )}
                            <ul className="space-y-0.5">
                                {group.items.map((item) => {
                                    const active =
                                        item.href === '/'
                                            ? path === '/'
                                            : path === item.href || path.startsWith(`${item.href}/`);
                                    const badge =
                                        item.href === '/laporan/rekap-permintaan' && belumTuntas > 0
                                            ? String(belumTuntas)
                                            : item.badge;
                                    const link = (
                                        <Link
                                            href={item.href}
                                            onClick={onNavigate}
                                            aria-current={active ? 'page' : undefined}
                                            className={cn(
                                                'group relative flex h-9 items-center gap-3 rounded-lg px-2.5 text-sm font-medium transition-colors',
                                                collapsed && 'justify-center px-0',
                                                active
                                                    ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                                                    : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                                            )}
                                        >
                                            <item.icon className="size-4 shrink-0" />
                                            {!collapsed && (
                                                <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                                                    <span className="truncate">{item.title}</span>
                                                    {badge && (
                                                        <span
                                                            className={cn(
                                                                'flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none',
                                                                active
                                                                    ? 'bg-primary-foreground/25 text-primary-foreground'
                                                                    : 'bg-sidebar-accent text-sidebar-muted',
                                                            )}
                                                        >
                                                            {badge}
                                                        </span>
                                                    )}
                                                </span>
                                            )}
                                        </Link>
                                    );

                                    if (!collapsed) {
                                        return <li key={`${group.label}-${item.title}`}>{link}</li>;
                                    }

                                    return (
                                        <li key={`${group.label}-${item.title}`}>
                                            <Tooltip>
                                                <TooltipTrigger asChild>{link}</TooltipTrigger>
                                                <TooltipContent side="right">{item.title}</TooltipContent>
                                            </Tooltip>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ))}
                </nav>

                <div className="space-y-2 border-t border-sidebar-border p-2.5">
                    {!collapsed && (
                        <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/60 p-3">
                            <div className="flex items-center gap-2 text-xs font-medium">
                                <ShieldCheck className="size-4 text-primary" />
                                Sistem Pengadaan
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-sidebar-muted">
                                Data master, pengadaan, dan persediaan dalam satu panel.
                            </p>
                        </div>
                    )}
                    <Button
                        variant="ghost"
                        onClick={onToggle}
                        className={cn(
                            'w-full justify-start gap-3 text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                            collapsed && 'justify-center px-0',
                        )}
                    >
                        {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
                        {!collapsed && <span className="text-sm">Lipat sidebar</span>}
                    </Button>
                </div>
            </aside>
        </TooltipProvider>
    );
}
