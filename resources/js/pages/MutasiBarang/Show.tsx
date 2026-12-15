import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';
import { formatTime } from '@/lib/utils';

interface MutasiBarang {
    id: number;
    timestamp: string;
    kode_barang: string;
    kode_barang_kontrak: string;
    nama_barang: string;
    satuan: string;
    stok_awal: number;
    stok_masuk: number;
    stok_keluar: number;
    stok_akhir: number;
    keterangan: string | null;
}

interface Props {
    mutasi_barang: MutasiBarang;
}

export default function Show({ mutasi_barang }: Props) {
    const fields = [
        { label: 'Timestamp', value: formatTime(mutasi_barang.timestamp) },
        { label: 'Kode Kontrak', value: mutasi_barang.kode_barang_kontrak },
        { label: 'Nama Barang', value: mutasi_barang.nama_barang },
        { label: 'Satuan', value: mutasi_barang.satuan },
        { label: 'Stok Awal', value: String(mutasi_barang.stok_awal) },
        { label: 'Stok Masuk', value: String(mutasi_barang.stok_masuk) },
        { label: 'Stok Keluar', value: String(mutasi_barang.stok_keluar) },
        { label: 'Stok Akhir', value: String(mutasi_barang.stok_akhir) },
        { label: 'Keterangan', value: mutasi_barang.keterangan ?? '-' },
    ];

    return (
        <>
            <Head title={`Mutasi: ${mutasi_barang.nama_barang}`} />
            <DetailModal title="Detail Mutasi Barang">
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
