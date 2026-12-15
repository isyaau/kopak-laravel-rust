import React from 'react';
import { Head } from '@inertiajs/react';

import { DetailModal } from '@/components/layout/detail-modal';

interface User {
    id: number;
    username: string;
    nama: string;
    role: string;
}

interface Props {
    user: User;
}

export default function Show({ user }: Props) {
    return (
        <>
            <Head title={`User: ${user.nama}`} />
            <DetailModal title="Detail User" editHref={`/user/${user.id}/edit`}>
                <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Username</dt>
                        <dd className="mt-1 text-sm font-medium">{user.username}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Nama</dt>
                        <dd className="mt-1 text-sm font-medium">{user.nama}</dd>
                    </div>
                    <div className="rounded-lg border bg-card px-4 py-3">
                        <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Role</dt>
                        <dd className="mt-1 text-sm font-medium capitalize">{user.role}</dd>
                    </div>
                </dl>
            </DetailModal>
        </>
    );
}
