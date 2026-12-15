import { useEffect, useState, type ReactNode } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import { Bell, ChevronsUpDown, LogOut, Menu, Moon, Search, Settings, Sun, UserRound } from 'lucide-react';
import { Toaster, toast } from 'sonner';

import { findGroupByPath, findTitleByPath } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { AppFooter } from '@/components/layout/app-footer';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { AppCommand } from '@/components/layout/app-command';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const notifications = [
    { title: 'PO-001/2026 disetujui', time: '5 menit lalu', tone: 'success' as const },
    { title: 'Stok Kertas A4 menipis', time: '1 jam lalu', tone: 'warning' as const },
    { title: 'Retur RET-001/2026 menunggu', time: '3 jam lalu', tone: 'default' as const },
];

type Theme = 'light' | 'dark';

function resolveInitialTheme(): Theme {
    if (typeof document === 'undefined') return 'light';
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function resolveInitialCollapsed(): boolean {
    if (typeof window === 'undefined') return false;
    try {
        return localStorage.getItem('sidebar') === 'collapsed';
    } catch {
        return false;
    }
}

export default function AppLayout({ children }: { children: ReactNode }) {
    const { url, component, props, flash } = usePage();
    const user = (props.auth as { user?: { name: string; email: string } } | undefined)?.user;
    const appName = typeof props.name === 'string' ? props.name : 'Koperasi Kopinka';
    const appVersion = typeof props.appVersion === 'string' ? props.appVersion : '0.1.0';
    const frameworkVersion = typeof props.frameworkVersion === 'string' ? props.frameworkVersion : '';
    const year = typeof props.year === 'number' ? props.year : new Date().getFullYear();
    const toastMessage = typeof flash?.toast === 'string' ? flash.toast : undefined;
    const toastError = typeof flash?.toast_error === 'string' ? flash.toast_error : undefined;
    const [collapsed, setCollapsed] = useState(resolveInitialCollapsed);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [commandOpen, setCommandOpen] = useState(false);
    const [theme, setTheme] = useState<Theme>(resolveInitialTheme);

    useEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', theme === 'dark');
        root.style.colorScheme = theme;

        try {
            localStorage.setItem('theme', theme);
        } catch {
            // Storage can be unavailable in private browsing; the theme still applies for this session.
        }
    }, [theme]);

    useEffect(() => {
        try {
            localStorage.setItem('sidebar', collapsed ? 'collapsed' : 'expanded');
        } catch {
            // Ignore storage failures; the sidebar still works for this session.
        }
    }, [collapsed]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                setCommandOpen((open) => !open);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (!toastMessage) return;
        toast.success(toastMessage, {
            description: 'Perubahan data berhasil disimpan.',
            duration: 3500,
        });
    }, [toastMessage]);

    useEffect(() => {
        if (!toastError) return;
        toast.error(toastError, {
            description: 'Periksa kembali file dan data yang akan diimpor.',
            duration: 5000,
        });
    }, [toastError]);

    const pageTitle = findTitleByPath(url);
    const groupTitle = findGroupByPath(url);
    const toggleTheme = () => setTheme((value) => (value === 'dark' ? 'light' : 'dark'));
    const initials =
        (user?.name ?? 'Administrator')
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || 'AD';

    if (component.startsWith('auth/')) {
        return <div className="min-h-screen bg-background">{children}</div>;
    }

    return (
        <div className="min-h-screen bg-background">
            <div className="flex min-h-screen">
                <div className="hidden lg:block">
                    <div className="sticky top-0 h-screen">
                        <AppSidebar collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
                    </div>
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-card/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-card/70 md:px-6">
                        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon" className="lg:hidden">
                                    <Menu className="size-5" />
                                    <span className="sr-only">Buka menu</span>
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="w-64 p-0">
                                <SheetHeader className="sr-only">
                                    <SheetTitle>Navigasi</SheetTitle>
                                </SheetHeader>
                                <AppSidebar
                                    collapsed={false}
                                    onToggle={() => setMobileOpen(false)}
                                    onNavigate={() => setMobileOpen(false)}
                                />
                            </SheetContent>
                        </Sheet>

                        <div className="flex min-w-0 flex-col">
                            <div className="hidden items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:flex">
                                <span>{groupTitle}</span>
                                <span className="text-border">/</span>
                                <span>Pengadaan ATK</span>
                            </div>
                            <h1 className="truncate text-sm font-semibold md:text-[15px]">{pageTitle}</h1>
                        </div>

                        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setCommandOpen(true)}
                                className="hidden h-9 w-56 justify-start gap-2 border-input/80 bg-muted/40 text-muted-foreground hover:bg-muted/70 lg:flex xl:w-64"
                            >
                                <Search className="size-4" />
                                <span className="text-sm">Cari sesuatu...</span>
                                <kbd className="ml-auto rounded border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    Ctrl K
                                </kbd>
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                className="lg:hidden"
                                onClick={() => setCommandOpen(true)}
                            >
                                <Search className="size-5" />
                            </Button>

                            <div className="hidden items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 xl:flex">
                                <span className="size-1.5 rounded-full bg-success" />
                                <span className="text-xs font-medium text-muted-foreground">Pusat</span>
                            </div>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={toggleTheme}
                                title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
                                aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
                            >
                                {theme === 'dark' ? <Sun className="size-5" /> : <Moon className="size-5" />}
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="relative">
                                        <Bell className="size-5" />
                                        <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-card" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-72">
                                    <DropdownMenuLabel className="flex items-center justify-between">
                                        Notifikasi
                                        <Badge variant="secondary">{notifications.length} baru</Badge>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {notifications.map((item) => (
                                        <DropdownMenuItem
                                            key={item.title}
                                            className="flex flex-col items-start gap-1 py-2"
                                        >
                                            <div className="flex w-full items-center gap-2">
                                                <span
                                                    className={cn(
                                                        'size-2 rounded-full',
                                                        item.tone === 'success' && 'bg-success',
                                                        item.tone === 'warning' && 'bg-warning',
                                                        item.tone === 'default' && 'bg-primary',
                                                    )}
                                                />
                                                <span className="text-sm font-medium">{item.title}</span>
                                            </div>
                                            <span className="pl-4 text-xs text-muted-foreground">{item.time}</span>
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-9 gap-2 px-1.5 sm:px-2">
                                        <div className="flex size-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                                            {initials}
                                        </div>
                                        <div className="hidden min-w-0 flex-col items-start text-left sm:flex">
                                            <span className="truncate text-sm font-medium leading-tight">
                                                {user?.name ?? 'Administrator'}
                                            </span>
                                            <span className="truncate text-[11px] leading-tight text-muted-foreground">
                                                {user?.email ?? 'admin@kopin.id'}
                                            </span>
                                        </div>
                                        <ChevronsUpDown className="hidden size-4 text-muted-foreground sm:block" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-56">
                                    <DropdownMenuLabel>
                                        <div className="flex flex-col">
                                            <span>{user?.name ?? 'Administrator'}</span>
                                            <span className="text-xs font-normal text-muted-foreground">
                                                {user?.email ?? 'admin@kopin.id'}
                                            </span>
                                        </div>
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem asChild>
                                        <Link href="/profile">
                                            <UserRound />
                                            Profil Saya
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                        <Link href="/profile">
                                            <Settings />
                                            Pengaturan Akun
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={toggleTheme}>
                                        {theme === 'dark' ? <Sun /> : <Moon />}
                                        {theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onSelect={() => router.post('/logout')}
                                    >
                                        <LogOut />
                                        Keluar
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </header>

                    <main className="flex-1">
                        <div key={url} className="page-transition mx-auto w-full max-w-[1500px] p-4 md:p-6 lg:p-8">
                            {children}
                        </div>
                    </main>

                    <AppFooter
                        appName={appName}
                        appVersion={appVersion}
                        frameworkVersion={frameworkVersion}
                        year={year}
                    />
                </div>
            </div>

            <AppCommand open={commandOpen} onOpenChange={setCommandOpen} />
            <Toaster position="top-right" richColors closeButton theme={theme} />
        </div>
    );
}
