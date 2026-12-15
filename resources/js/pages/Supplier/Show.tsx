import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Supplier {
    id: number;
    nama_supplier: string;
    nama_perusahaan: string;
    alamat: string;
    telepon: string;
}

interface Props {
    supplier: Supplier;
}

export default function Show({ supplier }: Props) {
    return (
        <>
            <Head title={`Supplier: ${supplier.nama_supplier}`} />
            <DetailModal title="Detail Supplier" editHref={`/supplier/${supplier.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Nama Supplier
                        </dt>
                        <dd className="mt-1 text-sm font-medium">{supplier.nama_supplier}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Nama Perusahaan
                        </dt>
                        <dd className="mt-1 text-sm font-medium">{supplier.nama_perusahaan}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3 sm:col-span-2">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Alamat</dt>
                        <dd className="mt-1 text-sm font-medium">{supplier.alamat}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Telepon</dt>
                        <dd className="mt-1 text-sm font-medium">{supplier.telepon}</dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
