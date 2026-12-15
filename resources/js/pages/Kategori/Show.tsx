import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Kategori {
    id: number;
    kode_kategori: string;
    nama_kategori: string;
}

interface Props {
    kategori: Kategori;
}

export default function Show({ kategori }: Props) {
    return (
        <>
            <Head title={`Kategori: ${kategori.nama_kategori}`} />
            <DetailModal title="Detail Kategori" editHref={`/kategori/${kategori.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Kode</dt>
                        <dd className="mt-1 text-sm font-medium">{kategori.kode_kategori}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nama</dt>
                        <dd className="mt-1 text-sm font-medium">{kategori.nama_kategori}</dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
