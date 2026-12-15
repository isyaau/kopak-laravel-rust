import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/utils';

interface Permintaan {
    id: number;
    nomor_nemo: string;
    tanggal: string;
    tanggal_penyelesaian: string | null;
    id_divisi: number;
}

interface Detail {
    id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    qty: number;
    keterangan: string | null;
}

interface Divisi {
    id: number;
    nama_divisi: string;
}

interface Props {
    permintaan: Permintaan;
    detail: Detail[];
    divisi: Divisi[];
}

export default function Show({ permintaan, detail, divisi }: Props) {
    const divisiName =
        divisi.find((item) => item.id === permintaan.id_divisi)?.nama_divisi ?? String(permintaan.id_divisi);
    const totalQty = detail.reduce((sum, item) => sum + item.qty, 0);

    const summary = [
        { label: 'No. Nemo', value: permintaan.nomor_nemo },
        { label: 'Tanggal', value: formatDate(permintaan.tanggal) },
        {
            label: 'Tanggal Penyelesaian',
            value: permintaan.tanggal_penyelesaian ? formatDate(permintaan.tanggal_penyelesaian) : '-',
        },
        { label: 'Divisi', value: divisiName },
        { label: 'Jumlah Item', value: String(detail.length) },
        { label: 'Total Qty', value: String(totalQty) },
    ];

    return (
        <>
            <Head title={`Permintaan: ${permintaan.nomor_nemo}`} />
            <DetailModal
                title="Detail Permintaan"
                description={`Rincian permintaan barang ${permintaan.nomor_nemo} dari divisi ${divisiName}.`}
                editHref={`/permintaan/${permintaan.id}/edit`}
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
                        <h2 className="text-sm font-semibold">Detail Barang Permintaan</h2>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Kode Barang</TableHead>
                                <TableHead>Nama Barang</TableHead>
                                <TableHead>Satuan</TableHead>
                                <TableHead className="text-right">Qty</TableHead>
                                <TableHead>Keterangan</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {detail.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="text-muted-foreground">{item.kode_barang}</TableCell>
                                    <TableCell className="font-medium">{item.nama_barang}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.satuan}</TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">{item.qty}</TableCell>
                                    <TableCell className="text-muted-foreground">{item.keterangan || '-'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </DetailModal>
        </>
    );
}
