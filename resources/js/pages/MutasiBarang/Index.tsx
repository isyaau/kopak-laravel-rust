import { Head, Link } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatTime } from '@/lib/utils';

interface MutasiBarang {
    id: number;
    timestamp: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    stok_awal: number;
    stok_masuk: number;
    stok_keluar: number;
    stok_akhir: number;
    keterangan: string | null;
}

interface Props {
    mutasi: Paginator<MutasiBarang>;
}

const headers = [
    'Timestamp',
    'Kode Barang',
    'Nama Barang',
    'Satuan',
    'Stok Awal',
    'Stok Masuk',
    'Stok Keluar',
    'Stok Akhir',
    'Keterangan',
];

export default function Index({ mutasi }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Mutasi Barang" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Mutasi Barang</h1>
                    <p className="mt-1 text-sm text-muted-foreground">Riwayat perubahan stok per barang vendor.</p>
                </div>
                <Button asChild variant="outline">
                    <Link href="/audit-stok">
                        <ShieldCheck />
                        Audit Stok &amp; Mutasi
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari nama atau kode barang..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                {headers.map((heading) => (
                                    <th
                                        key={heading}
                                        className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                                    >
                                        {heading}
                                    </th>
                                ))}
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {mutasi.data.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={headers.length + 1}
                                        className="px-4 py-10 text-center text-sm text-muted-foreground"
                                    >
                                        Belum ada data mutasi barang.
                                    </td>
                                </tr>
                            ) : (
                                mutasi.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm whitespace-nowrap">
                                            {formatTime(item.timestamp)}
                                        </td>
                                        <td className="px-3 py-2 text-sm font-medium">{item.kode_barang}</td>
                                        <td className="px-3 py-2 text-sm">{item.nama_barang}</td>
                                        <td className="px-3 py-2 text-sm">{item.satuan}</td>
                                        <td className="px-3 py-2 text-sm tabular-nums font-medium text-slate-500 dark:text-slate-400">
                                            {item.stok_awal}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                                            {item.stok_masuk > 0 ? `+${item.stok_masuk}` : item.stok_masuk}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums font-semibold text-red-600 dark:text-red-400">
                                            {item.stok_keluar > 0 ? `-${item.stok_keluar}` : item.stok_keluar}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                                            {item.stok_akhir}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-muted-foreground">
                                            {item.keterangan ?? '-'}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions viewHref={`/mutasi-barang/${item.id}`} />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={mutasi} baseUrl="/mutasi-barang" />
            </div>
        </div>
    );
}
