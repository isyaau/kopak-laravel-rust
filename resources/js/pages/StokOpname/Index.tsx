import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ClipboardCheck, Info, Plus, Scale } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate, formatTime } from '@/lib/utils';

interface StokOpname {
    id: number;
    tanggal: string;
    petugas: string;
    catatan: string | null;
    jumlah_item: number;
    total_selisih: number;
    created_at: string;
    updated_at: string;
}

interface Ringkasan {
    total_opname: number;
    total_item: number;
    total_selisih: number;
}

interface Props {
    riwayat: Paginator<StokOpname>;
    ringkasan: Ringkasan;
}

const headers = ['Tanggal', 'Petugas', 'Item Disesuaikan', 'Total Selisih', 'Catatan', 'Dicatat', 'Aksi'];

const langkah = [
    {
        title: 'Hitung stok fisik',
        description: 'Lakukan penghitungan fisik barang di gudang atau ruang penyimpanan.',
    },
    {
        title: 'Isi stok fisik',
        description: 'Mulai opname, lalu masukkan jumlah fisik setiap barang yang berbeda dari sistem.',
    },
    {
        title: 'Sistem menyesuaikan',
        description:
            'Selisih dihitung otomatis dan dicatat sebagai mutasi penyesuaian. Stok sistem mengikuti stok fisik.',
    },
    {
        title: 'Riwayat tersimpan',
        description: 'Setiap opname tersimpan lengkap dengan petugas, waktu, stok sistem, stok fisik, dan selisihnya.',
    },
];

export default function Index({ riwayat, ringkasan }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Stok Opname" />
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Stok Opname</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Atasi ketidakcocokan stok fisik dengan stok sistem melalui opname dan mutasi penyesuaian
                        otomatis.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline">
                        <Link href="/audit-stok">
                            <Scale />
                            Audit Stok
                        </Link>
                    </Button>
                    <Button asChild>
                        <Link href="/stok-opname/create">
                            <Plus />
                            Mulai Opname
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-4 shadow-sm">
                <div className="flex items-center gap-2 text-sm font-semibold">
                    <Info className="size-4 text-primary" />
                    Cara mengatasi selisih stok fisik dan sistem
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {langkah.map((item, index) => (
                        <div key={item.title} className="rounded-lg border bg-muted/30 p-3">
                            <div className="flex items-center gap-2">
                                <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                    {index + 1}
                                </span>
                                <span className="text-sm font-medium">{item.title}</span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                        </div>
                    ))}
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                    Jika riwayat mutasi bermasalah (rantai putus atau stok tidak sinkron), rapikan dulu melalui menu
                    <Link
                        href="/audit-stok"
                        className="mx-1 inline-flex items-center gap-0.5 font-medium text-primary hover:underline"
                    >
                        Audit Stok &amp; Mutasi
                        <ArrowRight className="size-3" />
                    </Link>
                    sebelum melakukan opname.
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                        <ClipboardCheck className="size-3.5 text-primary" /> Total Opname
                    </div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{ringkasan.total_opname}</div>
                    <div className="mt-1 text-xs text-muted-foreground">Sesi opname tersimpan</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Item Disesuaikan</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{ringkasan.total_item}</div>
                    <div className="mt-1 text-xs text-muted-foreground">Barang dengan selisih fisik vs sistem</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Total Unit Selisih</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{ringkasan.total_selisih}</div>
                    <div className="mt-1 text-xs text-muted-foreground">Akumulasi selisih absolut</div>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari petugas, tanggal, atau catatan..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                {headers.map((heading) => (
                                    <th
                                        key={heading}
                                        className="whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                                    >
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {riwayat.data.length === 0 ? (
                                <tr>
                                    <td colSpan={headers.length} className="px-4 py-12 text-center">
                                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                                            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                                                <ClipboardCheck className="size-5" />
                                            </div>
                                            <div className="text-sm font-medium">Belum ada riwayat stok opname</div>
                                            <p className="text-xs text-muted-foreground">
                                                Mulai opname saat stok fisik di gudang berbeda dengan stok yang tercatat
                                                di sistem.
                                            </p>
                                            <Button asChild size="sm" className="mt-1">
                                                <Link href="/stok-opname/create">
                                                    <Plus />
                                                    Mulai Opname
                                                </Link>
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                riwayat.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                                            {formatDate(item.tanggal)}
                                        </td>
                                        <td className="px-3 py-2 text-sm">{item.petugas}</td>
                                        <td className="px-3 py-2 text-sm tabular-nums">{item.jumlah_item} item</td>
                                        <td className="px-3 py-2 text-sm font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                                            {item.total_selisih} unit
                                        </td>
                                        <td className="max-w-sm truncate px-3 py-2 text-sm text-muted-foreground">
                                            {item.catatan ?? '-'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2 text-sm text-muted-foreground">
                                            {formatTime(item.created_at)}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions viewHref={`/stok-opname/${item.id}`} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {riwayat.data.length > 0 && <DataTablePagination paginator={riwayat} baseUrl="/stok-opname" />}
            </div>
        </div>
    );
}
