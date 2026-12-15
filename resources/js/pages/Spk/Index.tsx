import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate } from '@/lib/utils';

interface Spk {
    id: number;
    no_spk: string;
    tanggal_spk: string;
    nama: string;
}

interface Props {
    spk: Paginator<Spk>;
}

export default function Index({ spk }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar SPK" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar SPK</h1>
                <Button asChild>
                    <Link href="/spk/create">
                        <Plus />
                        Tambah SPK
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari nomor SPK atau nama..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    No. SPK
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Tanggal
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {spk.data.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data SPK.
                                    </td>
                                </tr>
                            ) : (
                                spk.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.no_spk}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal_spk)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama}</td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/spk/${item.id}`}
                                                editHref={`/spk/${item.id}/edit`}
                                                onDelete={() => router.delete(`/spk/${item.id}`)}
                                                deleteMessage="Hapus SPK ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={spk} baseUrl="/spk" />
            </div>
        </div>
    );
}
