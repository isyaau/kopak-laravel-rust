import { Head } from '@inertiajs/react';

import { TableSearch } from '@/components/ui/table-search';
import { formatDate, formatRupiah } from '@/lib/utils';

interface BandingkanHargaRow {
    kode_barang: string;
    nama_barang: string;
    supplier: string;
    harga_terakhir: number;
    tanggal_terakhir: string;
    no_po_terakhir: string;
    harga_max: number;
    harga_min: number;
    harga_rata: number;
    jumlah_po: number;
}

interface Props {
    rows: BandingkanHargaRow[];
}

const headers = [
    'Barang',
    'Supplier',
    'Harga Terakhir',
    'Pembelian Terakhir',
    'Harga Tertinggi',
    'Harga Terendah',
    'Harga Rata-rata',
    'Riwayat',
];

export default function BandingkanHarga({ rows }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Bandingkan Harga" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Bandingkan Harga</h1>
                <span className="text-sm text-muted-foreground">Total {rows.length} baris</span>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari nama produk..." />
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
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={headers.length}
                                        className="px-4 py-10 text-center text-sm text-muted-foreground"
                                    >
                                        Belum ada data pembelian untuk dibandingkan.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row, index) => (
                                    <tr
                                        key={`${row.kode_barang}-${row.supplier}-${index}`}
                                        className="transition-colors hover:bg-muted/50"
                                    >
                                        <td className="px-3 py-2 text-sm">
                                            <div className="font-medium text-foreground">{row.nama_barang}</div>
                                            <div className="text-xs text-muted-foreground">{row.kode_barang}</div>
                                        </td>
                                        <td className="px-3 py-2 text-sm">{row.supplier}</td>
                                        <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                                            {formatRupiah(row.harga_terakhir)}
                                        </td>
                                        <td className="px-3 py-2 text-sm">
                                            <div>{formatDate(row.tanggal_terakhir)}</div>
                                            <div className="text-xs text-muted-foreground">{row.no_po_terakhir}</div>
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums text-destructive">
                                            {formatRupiah(row.harga_max)}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums text-emerald-600 dark:text-emerald-400">
                                            {formatRupiah(row.harga_min)}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            {formatRupiah(row.harga_rata)}
                                        </td>
                                        <td className="px-3 py-2 text-sm">
                                            <span className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                                                {row.jumlah_po} PO
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
