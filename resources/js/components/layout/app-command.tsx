import { useMemo } from 'react';
import { router } from '@inertiajs/react';
import { ClipboardList, LayoutDashboard, PlusCircle, Search, ShoppingCart } from 'lucide-react';

import { navigation } from '@/lib/navigation';
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    CommandShortcut,
} from '@/components/ui/command';

interface AppCommandProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AppCommand({ open, onOpenChange }: AppCommandProps) {
    const groups = useMemo(() => navigation, []);

    const go = (href: string) => {
        onOpenChange(false);
        router.visit(href);
    };

    return (
        <CommandDialog open={open} onOpenChange={onOpenChange}>
            <CommandInput placeholder="Cari menu, halaman, atau aksi..." />
            <CommandList>
                <CommandEmpty>Tidak ada hasil.</CommandEmpty>
                <CommandGroup heading="Aksi Cepat">
                    <CommandItem onSelect={() => go('/permintaan/create')}>
                        <PlusCircle />
                        Buat Permintaan Baru
                        <CommandShortcut>P</CommandShortcut>
                    </CommandItem>
                    <CommandItem onSelect={() => go('/pembelian/create')}>
                        <ShoppingCart />
                        Buat Pembelian Baru
                        <CommandShortcut>B</CommandShortcut>
                    </CommandItem>
                    <CommandItem onSelect={() => go('/spk/create')}>
                        <ClipboardList />
                        Buat SPK Baru
                    </CommandItem>
                </CommandGroup>
                <CommandSeparator />
                {groups.map((group) => (
                    <CommandGroup key={group.label} heading={group.label}>
                        {group.items.map((item) => (
                            <CommandItem key={`${group.label}-${item.title}`} onSelect={() => go(item.href)}>
                                <item.icon />
                                {item.title}
                            </CommandItem>
                        ))}
                    </CommandGroup>
                ))}
                <CommandSeparator />
                <CommandGroup heading="Navigasi">
                    <CommandItem onSelect={() => go('/')}>
                        <LayoutDashboard />
                        Dashboard
                    </CommandItem>
                    <CommandItem onSelect={() => go('/')}>
                        <Search />
                        Lihat Semua Menu
                    </CommandItem>
                </CommandGroup>
            </CommandList>
        </CommandDialog>
    );
}
