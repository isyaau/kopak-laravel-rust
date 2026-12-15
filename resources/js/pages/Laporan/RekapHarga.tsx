import { Head, router } from '@inertiajs/react';

import { SearchableSelect } from '@/components/ui/searchable-select';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate, formatRupiah } from '@/lib/utils';

interface RekapHargaRow {
    kode_barang: string;
    nama_barang: string;
    kategori: string;
    id_kategori: number;
    supplier: string;
    id_supplier: number;
    harga_terakhir: number;
    tanggal_terakhir: string;
    no_po_terakhir: string;
    harga_max: number;
    harga_min: number;
    harga_rata: number;
    jumlah_po: number;
    harga_kontrak: number;
    selisih: number;
}

interface Kategori {
    id: number;
    kode_kategori: string;
    nama_kategori: string;
}

interface Supplier {
    id: number;
    nama_supplier: string;
}

interface Props {
    rows: RekapHargaRow[];
    kategori: Kategori[];
    supplier: Supplier[];
}

const headers = [
    'Produk',
    'Kategori',
    'Supplier',
    'Harga Terakhir',
    'Pembelian Terakhir',
    'Harga Tertinggi',
    'Harga Terendah',
    'Harga Rata-rata',
    'Riwayat',
    'vs Harga Kontrak',
];

export default function RekapHarga({ rows, kategori, supplier }: Props) {
    const params = new URLSearchParams(window.location.search);
    const currentKategori = params.get('kategori') ?? '';
    const currentSupplier = params.get('supplier') ?? '';

    const filter = (key: 'kategori' | 'supplier', value: string) => {
        const next: Record<string, string> = {};

        new URLSearchParams(window.location.search).forEach((paramValue, paramKey) => {
            if (paramKey !== 'page' && paramKey !== key) next[paramKey] = paramValue;
        });

        if (value) next[key] = value;

        router.get('/laporan/rekap-harga', next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const kategoriOptions = [
        { value: '', label: 'Semua Kategori' },
        ...kategori.map((item) => ({
            value: String(item.id),
            label: item.nama_kategori,
            keywords: item.kode_kategori,
        })),
    ];

    const supplierOptions = [
        { value: '', label: 'Semua Supplier' },
        ...supplier.map((item) => ({
            value: String(item.id),
            label: item.nama_supplier,
        })),
    ];

    return (
        <div className="space-y-6">
            <Head title="Rekap Harga" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Rekap Harga</h1>
                <span className="text-sm text-muted-foreground">Total {rows.length} produk</span>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm lg:flex-row lg:items-center">
                <TableSearch placeholder="Cari produk, kode, kategori, supplier..." />
                <div className="grid grid-cols-2 gap-3 lg:w-96">
                    <SearchableSelect
                        options={kategoriOptions}
                        value={currentKategori}
                        onChange={(value) => filter('kategori', value)}
                        placeholder="Semua Kategori"
                        searchPlaceholder="Cari kategori..."
                    />
                    <SearchableSelect
                        options={supplierOptions}
                        value={currentSupplier}
                        onChange={(value) => filter('supplier', value)}
                        placeholder="Semua Supplier"
                        searchPlaceholder="Cari supplier..."
                    />
                </div>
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
                                        Belum ada data pembelian untuk direkap.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row, index) => {
                                    const status =
                                        row.selisih === 0
                                            ? {
                                                  label: 'Sesuai kontrak',
                                                  className:
                                                      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
                                              }
                                            : row.selisih < 0
                                              ? {
                                                    label: 'Di bawah kontrak',
                                                    className:
                                                        'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
                                                }
                                              : {
                                                    label: 'Di atas kontrak',
                                                    className:
                                                        'bg-destructive/10 text-destructive dark:bg-destructive/20',
                                                };
                                    const selisihText = `${row.selisih > 0 ? '+' : ''}${formatRupiah(row.selisih)}`;

                                    return (
                                        <tr
                                            key={`${row.kode_barang}-${row.id_supplier}-${index}`}
                                            className="transition-colors hover:bg-muted/50"
                                        >
                                            <td className="px-3 py-2 text-sm">
                                                <div className="font-medium text-foreground">{row.nama_barang}</div>
                                                <div className="text-xs text-muted-foreground">{row.kode_barang}</div>
                                            </td>
                                            <td className="px-3 py-2 text-sm">{row.kategori}</td>
                                            <td className="px-3 py-2 text-sm">{row.supplier}</td>
                                            <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                                                {formatRupiah(row.harga_terakhir)}
                                            </td>
                                            <td className="px-3 py-2 text-sm">
                                                <div>{formatDate(row.tanggal_terakhir)}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.no_po_terakhir}
                                                </div>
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
                                            <td className="px-3 py-2 text-sm">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${status.className}`}
                                                >
                                                    {status.label}
                                                </span>
                                                <div className="mt-1 text-xs text-muted-foreground">
                                                    Harga Kontrak {formatRupiah(row.harga_kontrak)} · selisih{' '}
                                                    {selisihText}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
