import { Head, Link, router } from '@inertiajs/react';
import { Eye, Send } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { TableSearch } from '@/components/ui/table-search';
import { MONTHS_ID, formatDate } from '@/lib/utils';

interface RekapPermintaanRow {
    id: number;
    nomor_nemo: string;
    tanggal: string;
    divisi: string;
    qty_permintaan: number;
    sudah_dikirim: number;
    sisa: number;
    pemenuhan: number;
    sjn: string[];
}

interface Props {
    rows: RekapPermintaanRow[];
}

const headers = ['No Memo', 'Divisi', 'Tanggal', 'Qty Permintaan', 'Sudah Dikirim', 'Sisa', 'Pemenuhan', 'SJN', 'Aksi'];

const periodeOptions = [
    { value: '', label: 'Semua Periode' },
    { value: '1', label: 'Periode 1 (tgl 1-15)' },
    { value: '2', label: 'Periode 2 (tgl 16-akhir)' },
];

export default function RekapPermintaan({ rows }: Props) {
    const params = new URLSearchParams(window.location.search);
    const currentBulan = params.get('bulan') ?? '';
    const currentTahun = params.get('tahun') ?? '';
    const currentPeriode = params.get('periode') ?? '';

    const applyFilter = (updates: Record<string, string>) => {
        const next: Record<string, string> = {};

        new URLSearchParams(window.location.search).forEach((value, key) => {
            if (key !== 'page') next[key] = value;
        });

        if ('bulan' in updates) {
            if (updates.bulan) next.bulan = updates.bulan;
            else delete next.bulan;
        }

        if ('tahun' in updates) {
            if (updates.tahun) next.tahun = updates.tahun;
            else delete next.tahun;
        }

        if ('periode' in updates) {
            if (updates.periode) {
                if (!next.bulan || !next.tahun) {
                    const now = new Date();
                    next.bulan = next.bulan || String(now.getMonth() + 1);
                    next.tahun = next.tahun || String(now.getFullYear());
                }

                next.periode = updates.periode;
            } else {
                delete next.periode;
            }
        }

        if (('bulan' in updates || 'tahun' in updates) && (!next.bulan || !next.tahun)) {
            delete next.periode;
        }

        router.get('/laporan/rekap-permintaan', next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const tahunSekarang = new Date().getFullYear();
    const tahunOptions = [
        { value: '', label: 'Semua Tahun' },
        ...Array.from({ length: 8 }, (_, index) => {
            const tahun = tahunSekarang - index;

            return { value: String(tahun), label: String(tahun) };
        }),
    ];

    const bulanOptions = [
        { value: '', label: 'Semua Bulan' },
        ...MONTHS_ID.map((label, index) => ({ value: String(index + 1), label })),
    ];

    const totalQty = rows.reduce((sum, row) => sum + row.qty_permintaan, 0);
    const totalKirim = rows.reduce((sum, row) => sum + row.sudah_dikirim, 0);
    const totalSisa = rows.reduce((sum, row) => sum + row.sisa, 0);

    return (
        <div className="space-y-6">
            <Head title="Rekap Pemenuhan Permintaan" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Rekap Pemenuhan Permintaan</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Permintaan yang belum terpenuhi penuh tampil di atas (sisa terbesar lebih dulu). Yang sudah 100%
                        ditempatkan di bagian bawah.
                    </p>
                </div>
                <span className="text-sm text-muted-foreground">Total {rows.length} permintaan</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Qty Permintaan</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{totalQty}</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Sudah Dikirim</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {totalKirim}
                    </div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Sisa</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-destructive">{totalSisa}</div>
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm lg:flex-row lg:items-center">
                <TableSearch placeholder="Cari no memo atau divisi..." />
                <div className="grid grid-cols-2 gap-3 lg:w-[30rem] lg:grid-cols-3">
                    <SearchableSelect
                        options={bulanOptions}
                        value={currentBulan}
                        onChange={(value) => applyFilter({ bulan: value })}
                        placeholder="Semua Bulan"
                        searchPlaceholder="Cari bulan..."
                    />
                    <SearchableSelect
                        options={tahunOptions}
                        value={currentTahun}
                        onChange={(value) => applyFilter({ tahun: value })}
                        placeholder="Semua Tahun"
                        searchPlaceholder="Cari tahun..."
                    />
                    <SearchableSelect
                        options={periodeOptions}
                        value={currentPeriode}
                        onChange={(value) => applyFilter({ periode: value })}
                        placeholder="Semua Periode"
                        searchPlaceholder="Pilih periode..."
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
                                        Tidak ada permintaan pada filter yang dipilih.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => {
                                    const pemenuhan = Math.min(100, Math.max(0, Math.round(row.pemenuhan)));
                                    const pemenuhanClass =
                                        pemenuhan >= 100
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                            : pemenuhan > 0
                                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                              : 'bg-muted text-muted-foreground';

                                    return (
                                        <tr key={row.id} className="transition-colors hover:bg-muted/50">
                                            <td className="px-3 py-2 text-sm font-medium">{row.nomor_nemo}</td>
                                            <td className="px-3 py-2 text-sm">{row.divisi}</td>
                                            <td className="px-3 py-2 text-sm whitespace-nowrap">
                                                {formatDate(row.tanggal)}
                                            </td>
                                            <td className="px-3 py-2 text-sm tabular-nums">{row.qty_permintaan}</td>
                                            <td className="px-3 py-2 text-sm tabular-nums font-medium text-emerald-600 dark:text-emerald-400">
                                                {row.sudah_dikirim}
                                            </td>
                                            <td className="px-3 py-2 text-sm tabular-nums font-medium text-destructive">
                                                {row.sisa}
                                            </td>
                                            <td className="px-3 py-2 text-sm">
                                                <span
                                                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${pemenuhanClass}`}
                                                >
                                                    {pemenuhan}%
                                                </span>
                                            </td>
                                            <td className="px-3 py-2 text-sm">
                                                {row.sjn.length === 0 ? (
                                                    <span className="text-muted-foreground">-</span>
                                                ) : (
                                                    <div className="flex flex-wrap gap-1">
                                                        {row.sjn.map((nomor) => (
                                                            <span
                                                                key={nomor}
                                                                className="inline-flex rounded-full bg-muted px-2 py-0.5 text-xs font-medium"
                                                            >
                                                                {nomor}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-3 py-2 text-sm">
                                                <div className="flex items-center gap-1">
                                                    <Button asChild variant="ghost" size="icon" title="Detail">
                                                        <Link href={`/permintaan/${row.id}`}>
                                                            <Eye />
                                                        </Link>
                                                    </Button>
                                                    <Button
                                                        asChild
                                                        variant="ghost"
                                                        size="icon"
                                                        title={row.sisa > 0 ? 'Kirim' : 'Sudah terkirim penuh'}
                                                        className={
                                                            row.sisa <= 0 ? 'pointer-events-none opacity-40' : ''
                                                        }
                                                    >
                                                        <Link
                                                            href={`/pengiriman/create?permintaan=${encodeURIComponent(row.nomor_nemo)}`}
                                                            aria-disabled={row.sisa <= 0}
                                                        >
                                                            <Send />
                                                        </Link>
                                                    </Button>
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
