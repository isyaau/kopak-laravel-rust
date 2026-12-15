import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface Supplier {
    id: number;
    nama: string;
    nip: string;
    alamat: string | null;
    telepon: string | null;
    email: string | null;
    kontak: string | null;
    no_rekening: string | null;
    bank: string | null;
    npwp: string | null;
    limit_kredit: number;
    saldo_kredit: number;
    aktif: boolean;
    created_at: string;
    updated_at: string;
}

interface Props {
    supplier: Supplier;
}

export default function Show({ supplier }: Props) {
    const fields = [
        { label: 'Nama', value: supplier.nama },
        { label: 'NIP', value: supplier.nip },
        { label: 'Telepon', value: supplier.telepon ?? '-' },
        { label: 'Email', value: supplier.email ?? '-' },
        { label: 'Kontak', value: supplier.kontak ?? '-' },
        { label: 'No. Rekening', value: supplier.no_rekening ?? '-' },
        { label: 'Bank', value: supplier.bank ?? '-' },
        { label: 'NPWP', value: supplier.npwp ?? '-' },
        { label: 'Limit Kredit', value: `Rp ${supplier.limit_kredit.toLocaleString('id-ID')}` },
        { label: 'Saldo Kredit', value: `Rp ${supplier.saldo_kredit.toLocaleString('id-ID')}` },
    ];

    return (
        <>
            <Head title={`Supplier: ${supplier.nama}`} />
            <DetailModal title="Detail Supplier" editHref={`/suppliers/${supplier.id}/edit`}>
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
                                    supplier.aktif
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300'
                                        : 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300'
                                }`}
                            >
                                {supplier.aktif ? 'Aktif' : 'Nonaktif'}
                            </span>
                        </dd>
                    </div>
                    {supplier.alamat && (
                        <div className="rounded-lg border bg-card px-4 py-3 sm:col-span-2">
                            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                                Alamat
                            </dt>
                            <dd className="mt-1 text-sm font-medium">{supplier.alamat}</dd>
                        </div>
                    )}
                </dl>
            </DetailModal>
        </>
    );
}
