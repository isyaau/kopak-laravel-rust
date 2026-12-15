import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';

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
    suppliers: Paginator<Supplier>;
}

export default function Index({ suppliers }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Supplier" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Supplier</h1>
                <Button asChild>
                    <Link href="/suppliers/create">
                        <Plus />
                        Tambah Supplier
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    NIP
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Telepon
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Email
                                </th>
                                <th className="px-3 py-2 text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Status
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {suppliers.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data supplier.
                                    </td>
                                </tr>
                            ) : (
                                suppliers.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nip}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.telepon ?? '-'}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.email ?? '-'}</td>
                                        <td className="px-3 py-2 text-center">
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs ${
                                                    item.aktif
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-red-100 text-red-800'
                                                }`}
                                            >
                                                {item.aktif ? 'Aktif' : 'Nonaktif'}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/suppliers/${item.id}`}
                                                editHref={`/suppliers/${item.id}/edit`}
                                                onDelete={() => router.delete(`/suppliers/${item.id}`)}
                                                deleteMessage="Hapus supplier ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={suppliers} baseUrl="/suppliers" />
            </div>
        </div>
    );
}
