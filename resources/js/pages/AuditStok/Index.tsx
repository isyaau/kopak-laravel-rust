import { useState } from 'react';
import type { FormEvent } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    ClipboardCheck,
    History,
    Loader2,
    Pencil,
    RefreshCw,
    ShieldCheck,
    Trash2,
    Wrench,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { TableSearch } from '@/components/ui/table-search';
import { Textarea } from '@/components/ui/textarea';
import { formatTime } from '@/lib/utils';

interface AuditRow {
    barang_id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    status_barang: string;
    stok_barang: number;
    jumlah_mutasi: number;
    mutasi_terakhir: string | null;
    stok_akhir_mutasi: number | null;
    selisih: number;
    status: 'sesuai' | 'bermasalah' | 'belum_ada_mutasi';
    tidak_sinkron: boolean;
    rantai_rusak: boolean;
    stok_negatif: boolean;
    masalah: string[];
}

interface MutasiYatim {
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

interface AuditSummary {
    total_barang: number;
    sesuai: number;
    bermasalah: number;
    belum_ada_mutasi: number;
    tidak_sinkron: number;
    rantai_rusak: number;
    stok_negatif: number;
    total_mutasi: number;
    mutasi_yatim: number;
}

interface Props {
    rows: AuditRow[];
    orphans: MutasiYatim[];
    ringkasan: AuditSummary;
}

const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'bermasalah', label: 'Bermasalah' },
    { value: 'belum_ada_mutasi', label: 'Belum Ada Mutasi' },
    { value: 'sesuai', label: 'Sesuai' },
];

const headClass =
    'whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

function angkaSigned(value: number) {
    return value > 0 ? `+${value}` : String(value);
}

function statusBadge(row: AuditRow) {
    if (row.status === 'sesuai') {
        return (
            <Badge variant="success">
                <CheckCircle2 /> Sesuai
            </Badge>
        );
    }

    if (row.status === 'bermasalah') {
        return (
            <Badge variant="destructive">
                <AlertTriangle /> Bermasalah
            </Badge>
        );
    }

    return <Badge variant="secondary">Belum Ada Mutasi</Badge>;
}

export default function Index({ rows, orphans, ringkasan }: Props) {
    const params = new URLSearchParams(window.location.search);
    const currentStatus = params.get('status') ?? '';

    const [proses, setProses] = useState<string | null>(null);
    const [perbaikiTarget, setPerbaikiTarget] = useState<AuditRow | null>(null);
    const [perbaikiSemuaOpen, setPerbaikiSemuaOpen] = useState(false);
    const [koreksiTarget, setKoreksiTarget] = useState<AuditRow | null>(null);
    const [orphanTarget, setOrphanTarget] = useState<MutasiYatim | null>(null);

    const koreksiForm = useForm({
        stok_akhir: 0,
        keterangan: '',
    });

    const applyStatus = (value: string) => {
        const next: Record<string, string> = {};

        new URLSearchParams(window.location.search).forEach((paramValue, key) => {
            if (key !== 'status' && key !== 'page') next[key] = paramValue;
        });

        if (value) next.status = value;

        router.get('/audit-stok', next, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const jalankanPerbaiki = (row: AuditRow) => {
        const kunci = `perbaiki-${row.barang_id}`;
        setProses(kunci);

        router.post(
            `/audit-stok/${row.barang_id}/perbaiki`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setProses(null),
            },
        );
    };

    const jalankanPerbaikiSemua = () => {
        setPerbaikiSemuaOpen(false);
        setProses('semua');

        router.post(
            '/audit-stok/perbaiki-semua',
            {},
            {
                preserveScroll: true,
                onFinish: () => setProses(null),
            },
        );
    };

    const bukaKoreksi = (row: AuditRow) => {
        koreksiForm.clearErrors();
        koreksiForm.setData({ stok_akhir: row.stok_barang, keterangan: '' });
        setKoreksiTarget(row);
    };

    const submitKoreksi = (event: FormEvent) => {
        event.preventDefault();

        if (!koreksiTarget) return;

        koreksiForm.post(`/audit-stok/${koreksiTarget.barang_id}/koreksi`, {
            preserveScroll: true,
            onSuccess: () => {
                setKoreksiTarget(null);
                koreksiForm.reset();
            },
        });
    };

    const hapusOrphan = (orphan: MutasiYatim) => {
        setProses(`orphan-${orphan.id}`);

        router.delete(`/audit-stok/mutasi/${orphan.id}`, {
            preserveScroll: true,
            onFinish: () => setProses(null),
        });
    };

    const stokSaatIni = koreksiTarget?.stok_barang ?? 0;
    const selisihKoreksi = koreksiForm.data.stok_akhir - stokSaatIni;

    return (
        <div className="space-y-6">
            <Head title="Audit Stok & Mutasi" />

            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Audit Stok &amp; Mutasi</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Periksa kesesuaian stok barang vendor dengan riwayat mutasi, temukan anomali, lalu perbaiki
                        langsung dari halaman ini.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button asChild variant="outline">
                        <Link href="/mutasi-barang">
                            <History />
                            Lihat Mutasi
                        </Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/stok-opname">
                            <ClipboardCheck />
                            Stok Opname
                        </Link>
                    </Button>
                    <Button
                        type="button"
                        disabled={ringkasan.bermasalah === 0 || proses !== null}
                        onClick={() => setPerbaikiSemuaOpen(true)}
                    >
                        {proses === 'semua' ? <Loader2 className="animate-spin" /> : <Wrench />}
                        Perbaiki Semua
                    </Button>
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Total Barang</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums">{ringkasan.total_barang}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{ringkasan.total_mutasi} mutasi tercatat</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                        <ShieldCheck className="size-3.5 text-emerald-600" /> Sesuai
                    </div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {ringkasan.sesuai}
                    </div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                        <AlertTriangle className="size-3.5 text-destructive" /> Bermasalah
                    </div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-destructive">
                        {ringkasan.bermasalah}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                        {ringkasan.tidak_sinkron} tidak sinkron · {ringkasan.rantai_rusak} rantai rusak ·{' '}
                        {ringkasan.stok_negatif} negatif
                    </div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Belum Ada Mutasi</div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                        {ringkasan.belum_ada_mutasi}
                    </div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">
                        <RefreshCw className="size-3.5 text-amber-600" /> Mutasi Yatim
                    </div>
                    <div className="mt-1 text-xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                        {ringkasan.mutasi_yatim}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">Kode barang tidak ditemukan</div>
                </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm lg:flex-row lg:items-center">
                <TableSearch placeholder="Cari kode, nama, atau satuan barang..." />
                <div className="lg:w-64">
                    <SearchableSelect
                        options={statusOptions}
                        value={currentStatus}
                        onChange={applyStatus}
                        placeholder="Semua Status"
                        searchPlaceholder="Pilih status..."
                    />
                </div>
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                {[
                                    'Kode Barang',
                                    'Nama Barang',
                                    'Satuan',
                                    'Stok Barang',
                                    'Stok Akhir Mutasi',
                                    'Selisih',
                                    'Mutasi',
                                    'Status',
                                    'Analisis',
                                ].map((heading) => (
                                    <th key={heading} className={headClass}>
                                        {heading}
                                    </th>
                                ))}
                                <th className={`${headClass} text-right`}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {rows.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Tidak ada data barang pada filter yang dipilih.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row) => (
                                    <tr key={row.barang_id} className="align-top transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm font-medium whitespace-nowrap">
                                            {row.kode_barang}
                                        </td>
                                        <td className="px-3 py-2 text-sm">{row.nama_barang}</td>
                                        <td className="px-3 py-2 text-sm">{row.satuan}</td>
                                        <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                                            {row.stok_barang}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            {row.stok_akhir_mutasi ?? '-'}
                                        </td>
                                        <td
                                            className={`px-3 py-2 text-sm font-semibold tabular-nums ${
                                                row.selisih === 0 ? 'text-muted-foreground' : 'text-destructive'
                                            }`}
                                        >
                                            {row.selisih === 0 ? '-' : angkaSigned(row.selisih)}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            {row.jumlah_mutasi > 0 ? (
                                                <Link
                                                    href={`/mutasi-barang?q=${encodeURIComponent(row.kode_barang)}`}
                                                    className="text-primary hover:underline"
                                                >
                                                    {row.jumlah_mutasi} mutasi
                                                </Link>
                                            ) : (
                                                <span className="text-muted-foreground">0</span>
                                            )}
                                            {row.mutasi_terakhir && (
                                                <div className="text-xs text-muted-foreground">
                                                    Terakhir {formatTime(row.mutasi_terakhir)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">{statusBadge(row)}</td>
                                        <td className="max-w-sm px-3 py-2">
                                            {(row.tidak_sinkron || row.rantai_rusak || row.stok_negatif) && (
                                                <div className="mb-1 flex flex-wrap gap-1">
                                                    {row.tidak_sinkron && (
                                                        <Badge variant="warning">Tidak sinkron</Badge>
                                                    )}
                                                    {row.rantai_rusak && (
                                                        <Badge variant="destructive">Rantai rusak</Badge>
                                                    )}
                                                    {row.stok_negatif && <Badge variant="destructive">Negatif</Badge>}
                                                </div>
                                            )}
                                            {row.masalah.length > 0 ? (
                                                <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                                                    {row.masalah.map((item) => (
                                                        <li key={item}>{item}</li>
                                                    ))}
                                                </ul>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">
                                                    {row.status === 'belum_ada_mutasi'
                                                        ? 'Belum ada riwayat mutasi untuk barang ini.'
                                                        : 'Stok dan mutasi konsisten.'}
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">
                                            <div className="flex items-center justify-end gap-1">
                                                {row.status === 'bermasalah' && row.jumlah_mutasi > 0 && (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-muted-foreground hover:text-primary"
                                                        title="Perbaiki data mutasi dan stok"
                                                        aria-label="Perbaiki data mutasi dan stok"
                                                        disabled={proses !== null}
                                                        onClick={() => setPerbaikiTarget(row)}
                                                    >
                                                        <Wrench />
                                                    </Button>
                                                )}
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-muted-foreground hover:text-primary"
                                                    title="Koreksi stok"
                                                    aria-label="Koreksi stok"
                                                    disabled={proses !== null}
                                                    onClick={() => bukaKoreksi(row)}
                                                >
                                                    <Pencil />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {orphans.length > 0 && (
                <div className="space-y-3">
                    <div>
                        <h2 className="text-lg font-semibold tracking-tight">Mutasi Yatim</h2>
                        <p className="text-sm text-muted-foreground">
                            Mutasi berikut memakai kode barang yang sudah tidak ada di data barang vendor. Hapus bila
                            data mutasi ini sudah tidak diperlukan.
                        </p>
                    </div>
                    <div className="rounded-xl border bg-card shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-border">
                                <thead className="bg-muted/50">
                                    <tr>
                                        {[
                                            'Timestamp',
                                            'Kode Barang',
                                            'Nama Barang',
                                            'Satuan',
                                            'Stok Awal',
                                            'Masuk',
                                            'Keluar',
                                            'Stok Akhir',
                                            'Keterangan',
                                        ].map((heading) => (
                                            <th key={heading} className={headClass}>
                                                {heading}
                                            </th>
                                        ))}
                                        <th className={`${headClass} text-right`}>Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {orphans.map((orphan) => (
                                        <tr key={orphan.id} className="transition-colors hover:bg-muted/50">
                                            <td className="px-3 py-2 text-sm whitespace-nowrap">
                                                {formatTime(orphan.timestamp)}
                                            </td>
                                            <td className="px-3 py-2 text-sm font-medium whitespace-nowrap">
                                                {orphan.kode_barang}
                                            </td>
                                            <td className="px-3 py-2 text-sm">{orphan.nama_barang}</td>
                                            <td className="px-3 py-2 text-sm">{orphan.satuan}</td>
                                            <td className="px-3 py-2 text-sm tabular-nums">{orphan.stok_awal}</td>
                                            <td className="px-3 py-2 text-sm tabular-nums text-emerald-600">
                                                {orphan.stok_masuk > 0 ? `+${orphan.stok_masuk}` : orphan.stok_masuk}
                                            </td>
                                            <td className="px-3 py-2 text-sm tabular-nums text-red-600">
                                                {orphan.stok_keluar > 0 ? `-${orphan.stok_keluar}` : orphan.stok_keluar}
                                            </td>
                                            <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                                                {orphan.stok_akhir}
                                            </td>
                                            <td className="px-3 py-2 text-sm text-muted-foreground">
                                                {orphan.keterangan ?? '-'}
                                            </td>
                                            <td className="px-3 py-2">
                                                <div className="flex justify-end">
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                        title="Hapus mutasi yatim"
                                                        aria-label="Hapus mutasi yatim"
                                                        disabled={proses !== null}
                                                        onClick={() => setOrphanTarget(orphan)}
                                                    >
                                                        <Trash2 />
                                                    </Button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            <ConfirmDialog
                open={perbaikiTarget !== null}
                onOpenChange={(open) => !open && setPerbaikiTarget(null)}
                title="Perbaiki Data Stok"
                description={
                    perbaikiTarget
                        ? `Rantai mutasi ${perbaikiTarget.kode_barang} (${perbaikiTarget.nama_barang}) akan dihitung ulang dari mutasi pertama, lalu stok barang vendor disamakan dengan stok akhir mutasi terakhir.`
                        : ''
                }
                confirmLabel="Perbaiki"
                processing={perbaikiTarget !== null && proses === `perbaiki-${perbaikiTarget.barang_id}`}
                onConfirm={() => {
                    const target = perbaikiTarget;
                    setPerbaikiTarget(null);
                    if (target) jalankanPerbaiki(target);
                }}
            />

            <ConfirmDialog
                open={perbaikiSemuaOpen}
                onOpenChange={setPerbaikiSemuaOpen}
                title="Perbaiki Semua Data"
                description="Semua barang yang memiliki mutasi akan dihitung ulang rantai mutasinya dan stok barang vendor disamakan dengan stok akhir mutasi terakhir. Mutasi yang sudah konsisten tidak diubah."
                confirmLabel="Perbaiki Semua"
                processing={proses === 'semua'}
                onConfirm={jalankanPerbaikiSemua}
            />

            <ConfirmDialog
                open={orphanTarget !== null}
                onOpenChange={(open) => !open && setOrphanTarget(null)}
                title="Hapus Mutasi Yatim"
                description={
                    orphanTarget
                        ? `Mutasi ${orphanTarget.kode_barang} - ${orphanTarget.nama_barang} akan dihapus permanen dari riwayat mutasi.`
                        : ''
                }
                confirmLabel="Hapus"
                processing={orphanTarget !== null && proses === `orphan-${orphanTarget.id}`}
                onConfirm={() => {
                    const target = orphanTarget;
                    setOrphanTarget(null);
                    if (target) hapusOrphan(target);
                }}
            />

            <Dialog
                open={koreksiTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setKoreksiTarget(null);
                        koreksiForm.clearErrors();
                    }
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Koreksi Stok</DialogTitle>
                        <DialogDescription>
                            {koreksiTarget
                                ? `Tetapkan stok akhir baru untuk ${koreksiTarget.kode_barang} - ${koreksiTarget.nama_barang}. Selisih akan dicatat sebagai mutasi koreksi.`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={submitKoreksi} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="stok_akhir">Stok Akhir Baru</Label>
                            <Input
                                id="stok_akhir"
                                type="number"
                                min={0}
                                step={1}
                                value={koreksiForm.data.stok_akhir}
                                onChange={(event) => koreksiForm.setData('stok_akhir', Number(event.target.value))}
                                required
                            />
                            {koreksiForm.errors.stok_akhir && (
                                <p className="text-xs text-destructive">{koreksiForm.errors.stok_akhir}</p>
                            )}
                            <p className="text-xs text-muted-foreground">
                                Stok saat ini {stokSaatIni}.{' '}
                                {selisihKoreksi === 0
                                    ? 'Tidak ada perubahan.'
                                    : selisihKoreksi > 0
                                      ? `Akan mencatat stok masuk ${selisihKoreksi}.`
                                      : `Akan mencatat stok keluar ${Math.abs(selisihKoreksi)}.`}
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="keterangan">Keterangan</Label>
                            <Textarea
                                id="keterangan"
                                value={koreksiForm.data.keterangan}
                                onChange={(event) => koreksiForm.setData('keterangan', event.target.value)}
                                placeholder="Contoh: Hasil stock opname atau koreksi input stok"
                                maxLength={500}
                                rows={3}
                                required
                            />
                            {koreksiForm.errors.keterangan && (
                                <p className="text-xs text-destructive">{koreksiForm.errors.keterangan}</p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={koreksiForm.processing}
                                onClick={() => {
                                    setKoreksiTarget(null);
                                    koreksiForm.clearErrors();
                                }}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={koreksiForm.processing || selisihKoreksi === 0}>
                                {koreksiForm.processing && <Loader2 className="animate-spin" />}
                                Simpan Koreksi
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
