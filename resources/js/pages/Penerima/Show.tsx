import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Penerima {
    id: number;
    nama: string;
    nip: string | null;
    unit_kerja: string;
    jabatan: string | null;
    telepon: string | null;
    email: string | null;
    aktif: boolean;
    created_at: string;
    updated_at: string;
}

interface Props {
    penerima: Penerima;
}

export default function Show({ penerima }: Props) {
    const fields = [
        { label: 'Nama', value: penerima.nama },
        { label: 'NIP', value: penerima.nip ?? '-' },
        { label: 'Unit Kerja', value: penerima.unit_kerja },
        { label: 'Jabatan', value: penerima.jabatan ?? '-' },
        { label: 'Telepon', value: penerima.telepon ?? '-' },
        { label: 'Email', value: penerima.email ?? '-' },
    ];

    return (
        <>
            <Head title={`Penerima: ${penerima.nama}`} />
            <DetailModal title="Detail Penerima" editHref={`/penerima/${penerima.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {fields.map((field) => (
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
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                    penerima.aktif
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                        : 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300'
                                }`}
                            >
                                {penerima.aktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                        </dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
