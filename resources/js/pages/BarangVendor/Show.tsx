import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface BarangVendor {
    id: number;
    kode_barang: string;
    kode_barang_kontrak: string | null;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
    keterangan: string | null;
}

interface Props {
    barang: BarangVendor;
}

export default function Show({ barang }: Props) {
    const fields = [
        { label: 'Kode Barang', value: barang.kode_barang },
        { label: 'Kode Barang Kontrak', value: barang.kode_barang_kontrak ?? '-' },
        { label: 'Nama Barang', value: barang.nama_barang },
        { label: 'Satuan', value: barang.satuan },
        { label: 'Stok', value: String(barang.stok) },
        { label: 'Status', value: barang.status_barang },
        { label: 'Keterangan', value: barang.keterangan ?? '-' },
    ];

    return (
        <>
            <Head title={`Barang: ${barang.nama_barang}`} />
            <DetailModal title="Detail Barang Vendor" editHref={`/barang-vendor/${barang.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {fields.map((field) => (
                        <div key={field.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {field.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{field.value}</dd>
                        </div>
                    ))}
                </dl>
            </DetailModal>
        </>
    );
}
