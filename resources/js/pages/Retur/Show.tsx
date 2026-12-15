import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate, formatRupiah } from '@/lib/utils';

interface Retur {
    id: number;
    no_permintaan: string;
    tanggal: string;
    no_retur: string;
    tanggal_ambil: string;
}

interface Detail {
    id: number;
    kode_barang_kontrak: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    harga_kontrak: number;
    qty_retur: number;
}

interface BarangVendor {
    kode_barang: string;
    status_barang: string;
}

interface BarangPengadaan {
    kode_barang: string;
    nama_barang: string;
}

interface Props {
    retur: Retur;
    detail: Detail[];
    barang: BarangVendor[];
    barang_pengadaan: BarangPengadaan[];
}

export default function Show({ retur, detail, barang, barang_pengadaan }: Props) {
    const kontrakLabel = (kode: string) => {
        const kontrak = barang_pengadaan.find((item) => item.kode_barang === kode);

        return kontrak ? `${kontrak.kode_barang} - ${kontrak.nama_barang}` : kode;
    };

    const statusBarang = (kode: string) => barang.find((item) => item.kode_barang === kode)?.status_barang;

    const totalQty = detail.reduce((sum, item) => sum + item.qty_retur, 0);
    const totalNilai = detail.reduce((sum, item) => sum + item.harga_kontrak * item.qty_retur, 0);

    const summary = [
        { label: 'No. Permintaan', value: retur.no_permintaan },
        { label: 'No. Retur', value: retur.no_retur },
        { label: 'Tanggal', value: formatDate(retur.tanggal) },
        { label: 'Tanggal Ambil', value: formatDate(retur.tanggal_ambil) },
        { label: 'Jumlah Item', value: String(detail.length) },
        { label: 'Total Qty Retur', value: String(totalQty) },
        { label: 'Total Nilai', value: formatRupiah(totalNilai) },
    ];

    return (
        <>
            <Head title={`Retur: ${retur.no_retur}`} />
            <DetailModal
                title="Detail Retur"
                description={`Retur barang ${retur.no_retur} untuk permintaan ${retur.no_permintaan}.`}
                editHref={`/retur/${retur.id}/edit`}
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
                </dl>

                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="border-b px-4 py-3">
                        <h2 className="text-sm font-semibold">Detail Barang Retur</h2>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Barang Vendor / Barang Kontrak</TableHead>
                                <TableHead>Satuan</TableHead>
                                <TableHead className="text-right">Harga Kontrak</TableHead>
                                <TableHead className="text-right">Qty Retur</TableHead>
                                <TableHead className="text-right">Subtotal</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {detail.map((item) => {
                                const status = statusBarang(item.kode_barang);

                                return (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            <div className="font-medium">{item.nama_barang}</div>
                                            <div className="mt-0.5 text-xs text-muted-foreground">
                                                Kontrak: {kontrakLabel(item.kode_barang_kontrak)}
                                            </div>
                                            {status && (
                                                <span
                                                    className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                                        status === 'Utama'
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                                            : 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300'
                                                    }`}
                                                >
                                                    {status}
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">{item.satuan}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatRupiah(item.harga_kontrak)}
                                        </TableCell>
                                        <TableCell className="text-right font-medium tabular-nums">
                                            {item.qty_retur}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {formatRupiah(item.harga_kontrak * item.qty_retur)}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            </DetailModal>
        </>
    );
}
