import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Divisi {
    id: number;
    nama_divisi: string;
    instansi: string | null;
}

interface Props {
    divisi: Divisi;
}

export default function Show({ divisi }: Props) {
    return (
        <>
            <Head title={`Divisi: ${divisi.nama_divisi}`} />
            <DetailModal title="Detail Divisi" editHref={`/divisi/${divisi.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">ID Divisi</dt>
                        <dd className="mt-1 text-sm font-medium">{divisi.id}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                            Nama Divisi
                        </dt>
                        <dd className="mt-1 text-sm font-medium">{divisi.nama_divisi}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Instansi</dt>
                        <dd className="mt-1 text-sm font-medium">{divisi.instansi || '-'}</dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
