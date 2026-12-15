import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

interface Kategori {
    id: number;
    kode_kategori: string;
    nama_kategori: string;
}

interface Props {
    kategori: Paginator<Kategori>;
}

export default function Index({ kategori }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Kategori" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Kategori</h1>
                <Button asChild>
                    <Link href="/kategori/create">
                        <Plus />
                        Tambah Kategori
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari kode atau nama kategori..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Kode
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama Kategori
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {kategori.data.length === 0 ? (
                                <tr>
                                    <td colSpan={3} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data kategori.
                                    </td>
                                </tr>
                            ) : (
                                kategori.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.kode_kategori}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_kategori}</td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/kategori/${item.id}`}
                                                editHref={`/kategori/${item.id}/edit`}
                                                onDelete={() => router.delete(`/kategori/${item.id}`)}
                                                deleteMessage="Hapus kategori ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={kategori} baseUrl="/kategori" />
            </div>
        </div>
    );
}
