import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Atk {
    id: number;
    nama: string;
    kode: string;
    kategori: string;
    satuan: string;
    harga_satuan: number;
    stok_awal: number;
    stok_akhir: number;
    stok_minimal: number;
    satuan_pembelian: string | null;
    konversi: number;
    keterangan: string | null;
    aktif: boolean;
    created_at: string;
    updated_at: string;
}

interface Props {
    atk: Atk;
}

export default function Show({ atk }: Props) {
    const items = [
        { label: 'Kode', value: atk.kode },
        { label: 'Nama', value: atk.nama },
        { label: 'Kategori', value: atk.kategori },
        { label: 'Satuan', value: atk.satuan },
        { label: 'Harga Satuan', value: `Rp ${atk.harga_satuan.toLocaleString('id-ID')}` },
        { label: 'Stok Awal', value: atk.stok_awal.toLocaleString('id-ID') },
        { label: 'Stok Akhir', value: atk.stok_akhir.toLocaleString('id-ID') },
        { label: 'Stok Minimal', value: atk.stok_minimal.toLocaleString('id-ID') },
        { label: 'Satuan Pembelian', value: atk.satuan_pembelian ?? '-' },
        { label: 'Konversi', value: String(atk.konversi) },
    ];

    return (
        <>
            <Head title={`ATK: ${atk.nama}`} />
            <DetailModal title="Detail ATK" editHref={`/atk/${atk.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {items.map((item) => (
                        <div key={item.label} className="rounded-lg border bg-card px-4 py-3">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                {item.label}
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{item.value}</dd>
                        </div>
                    ))}
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status</dt>
                        <dd className="mt-1 text-sm font-medium">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                    atk.aktif
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                        : 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300'
                                }`}
                            >
                                {atk.aktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                        </dd>
                    </div>
                    {atk.keterangan && (
                        <div className="rounded-lg border bg-card px-4 py-3 sm:col-span-2">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Keterangan
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{atk.keterangan}</dd>
                        </div>
                    )}
                </dl>
            </DetailModal>
        </>
    );
}
