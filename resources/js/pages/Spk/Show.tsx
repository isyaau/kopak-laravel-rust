import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';
import { formatDate } from '@/lib/utils';

interface Spk {
    id: number;
    no_spk: string;
    tanggal_spk: string;
    nama: string;
}

interface Props {
    spk: Spk;
}

export default function Show({ spk }: Props) {
    return (
        <>
            <Head title={`SPK: ${spk.no_spk}`} />
            <DetailModal title="Detail SPK" editHref={`/spk/${spk.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">No. SPK</dt>
                        <dd className="mt-1 text-sm font-medium">{spk.no_spk}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Tanggal</dt>
                        <dd className="mt-1 text-sm font-medium">{formatDate(spk.tanggal_spk)}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3 sm:col-span-2">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nama</dt>
                        <dd className="mt-1 text-sm font-medium">{spk.nama}</dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
