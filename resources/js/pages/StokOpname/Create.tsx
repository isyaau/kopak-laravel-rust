import { useState } from 'react';
import type { FormEvent } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Info, Loader2, RotateCcw, Save, Search } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface BarangItem {
    id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
}

interface ItemPayload {
    barang_id: number;
    stok_fisik: number;
    keterangan: string;
}

interface Props {
    barang: BarangItem[];
    tanggal: string;
}

const headClass =
    'whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

function signed(value: number) {
    return value > 0 ? `+${value}` : String(value);
}

export default function Create({ barang, tanggal: defaultTanggal }: Props) {
    const [tanggal, setTanggal] = useState(defaultTanggal);
    const [catatan, setCatatan] = useState('');
    const [query, setQuery] = useState('');
    const [fisik, setFisik] = useState<Record<number, number>>(() =>
        Object.fromEntries(barang.map((item) => [item.id, item.stok])),
    );
    const [keterangan, setKeterangan] = useState<Record<number, string>>({});
    const [clientError, setClientError] = useState<string | null>(null);

    const form = useForm<{ tanggal: string; catatan: string; items: ItemPayload[] }>({
        tanggal: defaultTanggal,
        catatan: '',
        items: [],
    });

    const rows = barang.map((item) => {
        const stokFisik = fisik[item.id] ?? item.stok;
        return {
            item,
            stokFisik,
            selisih: stokFisik - item.stok,
            keterangan: keterangan[item.id] ?? '',
        };
    });

    const term = query.trim().toLowerCase();
    const visible = rows.filter(
        (row) =>
            !term ||
            row.item.kode_barang.toLowerCase().includes(term) ||
            row.item.nama_barang.toLowerCase().includes(term) ||
            row.item.satuan.toLowerCase().includes(term),
    );

    const changed = rows.filter((row) => row.selisih !== 0);
    const totalSelisih = changed.reduce((sum, row) => sum + Math.abs(row.selisih), 0);

    const resetKeSistem = () => {
        setFisik(Object.fromEntries(barang.map((item) => [item.id, item.stok])));
        setKeterangan({});
        setClientError(null);
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        setClientError(null);

        if (changed.length === 0) {
            setClientError(
                'Belum ada selisih. Ubah stok fisik minimal satu barang yang jumlahnya berbeda dari stok sistem.',
            );
            return;
        }

        for (const row of changed) {
            if (!Number.isInteger(row.stokFisik) || row.stokFisik < 0) {
                setClientError(`Stok fisik ${row.item.kode_barang} harus bilangan bulat 0 atau lebih.`);
                return;
            }
        }

        form.transform(() => ({
            tanggal,
            catatan: catatan.trim(),
            items: changed.map((row) => ({
                barang_id: row.item.id,
                stok_fisik: row.stokFisik,
                keterangan: row.keterangan.trim(),
            })),
        }));
        form.post('/stok-opname');
    };

    const serverError = Object.values(form.errors)[0];
    const errorMessage = clientError ?? (typeof serverError === 'string' ? serverError : null);

    return (
        <div className="space-y-6">
            <Head title="Mulai Stok Opname" />
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon" className="size-8">
                            <Link href="/stok-opname" aria-label="Kembali ke daftar stok opname">
                                <ArrowLeft />
                            </Link>
                        </Button>
                        <h1 className="text-2xl font-semibold tracking-tight">Mulai Stok Opname</h1>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Masukkan jumlah stok fisik hasil penghitungan. Hanya barang yang selisihnya berbeda yang akan
                        dicatat dan disesuaikan.
                    </p>
                </div>
            </div>

            <form onSubmit={submit} className="space-y-6">
                <div className="grid gap-4 rounded-xl border bg-card p-4 shadow-sm md:grid-cols-3">
                    <div className="space-y-1.5">
                        <Label htmlFor="tanggal">Tanggal Opname</Label>
                        <Input
                            id="tanggal"
                            type="date"
                            value={tanggal}
                            onChange={(event) => setTanggal(event.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-1.5 md:col-span-2">
                        <Label htmlFor="catatan">Catatan / Alasan Opname</Label>
                        <Textarea
                            id="catatan"
                            value={catatan}
                            onChange={(event) => setCatatan(event.target.value)}
                            placeholder="Contoh: Stock opname akhir bulan atau koreksi hasil hitung gudang"
                            rows={2}
                            maxLength={500}
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border bg-amber-50/70 p-3 text-xs text-amber-800 shadow-sm dark:bg-amber-950/20 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                        <Info className="mt-0.5 size-4 shrink-0" />
                        <span>
                            Selisih positif berarti stok fisik lebih banyak dari sistem (mutasi masuk). Selisih negatif
                            berarti stok fisik lebih sedikit (mutasi keluar). Stok sistem setelah disimpan akan
                            mengikuti stok fisik.
                        </span>
                    </div>
                </div>

                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="relative w-full sm:max-w-sm">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Cari kode, nama, atau satuan barang..."
                            className="h-9 w-full rounded-md border border-input bg-card pl-8 pr-3 text-sm shadow-sm transition-colors focus-visible:border-primary focus-visible:outline-none"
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
                                        'Stok Sistem',
                                        'Stok Fisik',
                                        'Selisih',
                                        'Keterangan Selisih',
                                    ].map((heading) => (
                                        <th key={heading} className={headClass}>
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {barang.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            Belum ada data barang vendor untuk diopname.
                                        </td>
                                    </tr>
                                ) : visible.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            Tidak ada barang yang cocok dengan pencarian.
                                        </td>
                                    </tr>
                                ) : (
                                    visible.map((row) => (
                                        <tr
                                            key={row.item.id}
                                            className={
                                                row.selisih !== 0
                                                    ? 'bg-amber-50/60 transition-colors dark:bg-amber-950/20'
                                                    : 'transition-colors hover:bg-muted/50'
                                            }
                                        >
                                            <td className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                                                {row.item.kode_barang}
                                            </td>
                                            <td className="px-3 py-2 text-sm">
                                                <div>{row.item.nama_barang}</div>
                                                <Badge variant="secondary" className="mt-0.5">
                                                    {row.item.status_barang}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-2 text-sm">{row.item.satuan}</td>
                                            <td className="px-3 py-2 text-sm font-medium tabular-nums">
                                                {row.item.stok}
                                            </td>
                                            <td className="px-3 py-2">
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    step={1}
                                                    value={row.stokFisik}
                                                    onChange={(event) => {
                                                        const raw = event.target.value;
                                                        const next = raw === '' ? 0 : Number(raw);
                                                        setFisik((current) => ({
                                                            ...current,
                                                            [row.item.id]: Number.isNaN(next) ? 0 : next,
                                                        }));
                                                    }}
                                                    className="h-9 w-28 tabular-nums"
                                                    aria-label={`Stok fisik ${row.item.nama_barang}`}
                                                />
                                            </td>
                                            <td className="px-3 py-2 text-sm font-semibold tabular-nums">
                                                {row.selisih === 0 ? (
                                                    <span className="text-muted-foreground">-</span>
                                                ) : row.selisih > 0 ? (
                                                    <span className="text-emerald-600 dark:text-emerald-400">
                                                        {signed(row.selisih)}
                                                    </span>
                                                ) : (
                                                    <span className="text-destructive">{signed(row.selisih)}</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-2">
                                                {row.selisih === 0 ? (
                                                    <span className="text-xs text-muted-foreground">Sesuai</span>
                                                ) : (
                                                    <Input
                                                        type="text"
                                                        value={row.keterangan}
                                                        onChange={(event) =>
                                                            setKeterangan((current) => ({
                                                                ...current,
                                                                [row.item.id]: event.target.value,
                                                            }))
                                                        }
                                                        placeholder="Contoh: barang rusak, salah hitung, hilang"
                                                        maxLength={500}
                                                        className="h-9 min-w-56"
                                                    />
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-col gap-3 border-t px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                            <span className="text-muted-foreground">
                                <span className="font-semibold text-foreground">{changed.length}</span> item akan
                                disesuaikan
                            </span>
                            <span className="text-muted-foreground">
                                Total selisih{' '}
                                <span className="font-semibold text-foreground tabular-nums">{totalSelisih}</span> unit
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" variant="outline" onClick={resetKeSistem} disabled={form.processing}>
                                <RotateCcw />
                                Samakan dengan Sistem
                            </Button>
                            <Button asChild variant="outline">
                                <Link href="/stok-opname">Batal</Link>
                            </Button>
                            <Button type="submit" disabled={form.processing || changed.length === 0}>
                                {form.processing ? <Loader2 className="animate-spin" /> : <Save />}
                                Simpan Opname
                            </Button>
                        </div>
                    </div>
                </div>

                {errorMessage && (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        {errorMessage}
                    </div>
                )}
            </form>
        </div>
    );
}
