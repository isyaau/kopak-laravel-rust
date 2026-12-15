import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';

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
    penerima: Paginator<Penerima>;
}

export default function Index({ penerima }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Penerima" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Penerima</h1>
                <Button asChild>
                    <Link href="/penerima/create">
                        <Plus />
                        Tambah Penerima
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
                                    Unit Kerja
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Jabatan
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Telepon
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
                            {penerima.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data penerima.
                                    </td>
                                </tr>
                            ) : (
                                penerima.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nip ?? '-'}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.unit_kerja}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.jabatan ?? '-'}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.telepon ?? '-'}</td>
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
                                                viewHref={`/penerima/${item.id}`}
                                                editHref={`/penerima/${item.id}/edit`}
                                                onDelete={() => router.delete(`/penerima/${item.id}`)}
                                                deleteMessage="Hapus penerima ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={penerima} baseUrl="/penerima" />
            </div>
        </div>
    );
}
