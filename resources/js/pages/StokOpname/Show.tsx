import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ClipboardCheck, History } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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

interface StokOpnameItem {
    id: number;
    id_stok_opname: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    stok_sistem: number;
    stok_fisik: number;
    selisih: number;
    keterangan: string | null;
}

interface Props {
    opname: StokOpname;
    items: StokOpnameItem[];
}

const headClass =
    'whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

function signed(value: number) {
    return value > 0 ? `+${value}` : String(value);
}

export default function Show({ opname, items }: Props) {
    return (
        <div className="space-y-6">
            <Head title={`Stok Opname #${opname.id}`} />
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <Button asChild variant="ghost" size="icon" className="size-8">
                            <Link href="/stok-opname" aria-label="Kembali ke daftar stok opname">
                                <ArrowLeft />
                            </Link>
                        </Button>
                        <h1 className="text-2xl font-semibold tracking-tight">Detail Stok Opname #{opname.id}</h1>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Ringkasan penyesuaian stok fisik terhadap stok sistem.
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
                        <Link href="/audit-stok">
                            <ClipboardCheck />
                            Audit Stok
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Tanggal Opname</div>
                    <div className="mt-1 text-base font-semibold">{formatDate(opname.tanggal)}</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Petugas</div>
                    <div className="mt-1 text-base font-semibold">{opname.petugas}</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Item Disesuaikan</div>
                    <div className="mt-1 text-base font-semibold tabular-nums">{opname.jumlah_item} item</div>
                </div>
                <div className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">Total Unit Selisih</div>
                    <div className="mt-1 text-base font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                        {opname.total_selisih} unit
                    </div>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-4 text-sm shadow-sm">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Catatan</div>
                <div className="mt-1">{opname.catatan ?? '-'}</div>
                <div className="mt-2 text-xs text-muted-foreground">Dicatat pada {formatTime(opname.created_at)}</div>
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
                                    'Keterangan',
                                ].map((heading) => (
                                    <th key={heading} className={headClass}>
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {items.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Tidak ada item pada opname ini.
                                    </td>
                                </tr>
                            ) : (
                                items.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                                            <Link
                                                href={`/mutasi-barang?q=${encodeURIComponent(item.kode_barang)}`}
                                                className="text-primary hover:underline"
                                            >
                                                {item.kode_barang}
                                            </Link>
                                        </td>
                                        <td className="px-3 py-2 text-sm">{item.nama_barang}</td>
                                        <td className="px-3 py-2 text-sm">{item.satuan}</td>
                                        <td className="px-3 py-2 text-sm tabular-nums">{item.stok_sistem}</td>
                                        <td className="px-3 py-2 text-sm font-medium tabular-nums">
                                            {item.stok_fisik}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            <Badge variant={item.selisih > 0 ? 'success' : 'destructive'}>
                                                {signed(item.selisih)}
                                            </Badge>
                                        </td>
                                        <td className="px-3 py-2 text-sm text-muted-foreground">
                                            {item.keterangan ?? '-'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <p className="text-xs text-muted-foreground">
                Setiap selisih di atas sudah dicatat sebagai mutasi penyesuaian pada halaman Mutasi Barang dengan
                keterangan berawalan &ldquo;Opname stok #{opname.id}&rdquo;.
            </p>
        </div>
    );
}
