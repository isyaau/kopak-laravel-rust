import {
    ArrowLeftRight,
    BarChart3,
    Boxes,
    ClipboardCheck,
    ClipboardList,
    FileBarChart,
    FileText,
    FolderTree,
    LayoutDashboard,
    Package,
    RefreshCw,
    Scale,
    Send,
    Settings2,
    ShieldCheck,
    ShoppingCart,
    Tags,
    Truck,
    Undo2,
    Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
    title: string;
    href: string;
    icon: LucideIcon;
    badge?: string;
}

export interface NavGroup {
    label: string;
    items: NavItem[];
}

export const navigation: NavGroup[] = [
    {
        label: 'Utama',
        items: [{ title: 'Dashboard', href: '/', icon: LayoutDashboard }],
    },
    {
        label: 'Master Data',
        items: [
            { title: 'Data Supplier', href: '/supplier', icon: Truck },
            { title: 'Data SPK', href: '/spk', icon: FileText },
            { title: 'Data Divisi', href: '/divisi', icon: FolderTree },
            { title: 'Kategori Barang', href: '/kategori', icon: Tags },
            { title: 'Barang Pengadaan', href: '/barang-pengadaan', icon: Package },
            { title: 'Mutasi Barang', href: '/mutasi-barang', icon: ArrowLeftRight },
            { title: 'Audit Stok & Mutasi', href: '/audit-stok', icon: ShieldCheck },
            { title: 'Stok Opname', href: '/stok-opname', icon: ClipboardCheck },
            { title: 'Barang Vendor', href: '/barang-vendor', icon: Boxes },
        ],
    },
    {
        label: 'Alur Pengadaan',
        items: [
            { title: 'Permintaan Barang', href: '/permintaan', icon: ClipboardList, badge: '1' },
            { title: 'Pembelian Barang', href: '/pembelian', icon: ShoppingCart, badge: '2' },
            { title: 'Pengiriman Barang', href: '/pengiriman', icon: Send, badge: '3' },
            { title: 'Retur Barang', href: '/retur', icon: Undo2, badge: '4' },
        ],
    },
    {
        label: 'Laporan',
        items: [
            { title: 'Rekap Harga', href: '/laporan/rekap-harga', icon: BarChart3 },
            { title: 'Bandingkan Harga', href: '/laporan/bandingkan-harga', icon: Scale },
            { title: 'Rekap Pemenuhan Permintaan', href: '/laporan/rekap-permintaan', icon: FileBarChart },
        ],
    },
    {
        label: 'Pengaturan',
        items: [
            { title: 'Manajemen User', href: '/user', icon: Users },
            { title: 'Pengaturan Sistem', href: '/settings', icon: Settings2 },
            { title: 'Pembaruan Aplikasi', href: '/pembaruan', icon: RefreshCw },
        ],
    },
];

export function findTitleByPath(path: string): string {
    const clean = path.split('?')[0];
    const flat = navigation.flatMap((group) => group.items);
    const match = flat
        .filter((item) => item.href !== '/' && clean.startsWith(item.href))
        .sort((a, b) => b.href.length - a.href.length)[0];
    if (match) {
        return clean.endsWith('/create')
            ? `Tambah ${match.title}`
            : clean.endsWith('/edit')
              ? `Edit ${match.title}`
              : match.title;
    }
    return clean === '/' ? 'Dashboard' : 'Halaman';
}

export function findGroupByPath(path: string): string {
    const clean = path.split('?')[0];
    if (clean === '/') return 'Utama';

    const group = navigation.find((entry) =>
        entry.items.some((item) => item.href !== '/' && clean.startsWith(item.href)),
    );

    return group?.label ?? 'Utama';
}
