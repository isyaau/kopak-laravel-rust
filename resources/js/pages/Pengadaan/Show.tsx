import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatRupiah, formatDate } from '@/lib/utils';

interface Atk {
    id: number;
    nama: string;
    kode: string;
    satuan: string;
}

interface ItemPengadaan {
    id: number;
    atk: Atk;
    jumlah: number;
    harga_satuan: number;
    subtotal: number;
    keterangan: string | null;
}

interface Pengadaan {
    id: number;
    no_surat: string;
    tanggal_pengajuan: string;
    tanggal_disetujui: string | null;
    no_pengadaan: string | null;
    tanggal_pengadaan: string | null;
    status: string;
    total_nilai: number;
    keterangan: string | null;
    pengaju: { id: number; nama: string; unit_kerja: string };
    created_at: string;
    updated_at: string;
}

interface Props {
    pengadaan: Pengadaan;
    items: ItemPengadaan[];
}

const statusColors: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    disetujui: 'bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300',
    ditolak: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300',
    diproses: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
    selesai: 'bg-secondary text-secondary-foreground',
};

export default function Show({ pengadaan, items }: Props) {
    const summary = [
        { label: 'No. Surat', value: pengadaan.no_surat },
        { label: 'Tanggal Pengajuan', value: formatDate(pengadaan.tanggal_pengajuan) },
        { label: 'No. Pengadaan', value: pengadaan.no_pengadaan ?? '-' },
        {
            label: 'Tanggal Pengadaan',
            value: pengadaan.tanggal_pengadaan ? formatDate(pengadaan.tanggal_pengadaan) : '-',
        },
        { label: 'Pengaju', value: `${pengadaan.pengaju?.nama ?? '-'} - ${pengadaan.pengaju?.unit_kerja ?? '-'}` },
        { label: 'Total Nilai', value: formatRupiah(pengadaan.total_nilai) },
    ];

    return (
        <>
            <Head title={`Pengadaan: ${pengadaan.no_surat}`} />
            <DetailModal
                title="Detail Pengadaan"
                description={`Pengajuan pengadaan ${pengadaan.no_surat} beserta rincian item.`}
                editHref={`/pengadaan/${pengadaan.id}/edit`}
            >
                <dl className="mb-4 grid gap-x-4 gap-y-3 sm:grid-cols-3">
                    {summary.map((field) => (
                        <div key={field.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {field.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{field.value}</dd>
                        </div>
                    ))}
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</dt>
                        <dd className="mt-1 text-sm font-medium">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusColors[pengadaan.status] ?? 'bg-secondary text-secondary-foreground'}`}
                            >
                                {pengadaan.status}
                            </span>
                        </dd>
                    </div>
                    {pengadaan.keterangan && (
                        <div className="rounded-lg border bg-card px-4 py-3 sm:col-span-2">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Keterangan
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{pengadaan.keterangan}</dd>
                        </div>
                    )}
                </dl>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="border-b px-4 py-3">
                        <h2 className="text-sm font-semibold">Item Pengadaan</h2>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>ATK</TableHead>
                                <TableHead>Kode</TableHead>
                                <TableHead>Satuan</TableHead>
                                <TableHead className="text-right">Jumlah</TableHead>
                                <TableHead className="text-right">Harga</TableHead>
                                <TableHead className="text-right">Subtotal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.atk?.nama}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.atk?.kode}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.atk?.satuan}</TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">{item.jumlah}</TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatRupiah(item.harga_satuan)}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {formatRupiah(item.subtotal)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </DetailModal>
        </>
    );
}
