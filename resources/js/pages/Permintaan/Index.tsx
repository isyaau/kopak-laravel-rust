import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate } from '@/lib/utils';

interface Permintaan {
    id: number;
    nomor_nemo: string;
    tanggal: string;
    tanggal_penyelesaian: string | null;
    divisi: string;
    jumlah_item: number;
    total_qty: number;
}

interface Props {
    permintaan: Paginator<Permintaan>;
}

const headClass = 'px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

export default function Index({ permintaan }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Permintaan" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Permintaan</h1>
                <Button asChild>
                    <Link href="/permintaan/create">
                        <Plus />
                        Tambah Permintaan
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari nomor memo atau divisi..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className={headClass}>ID Permintaan</th>
                                <th className={headClass}>Nomor Memo</th>
                                <th className={headClass}>Tanggal</th>
                                <th className={headClass}>Tanggal Penyelesaian</th>
                                <th className={headClass}>Divisi</th>
                                <th className={headClass}>Jumlah Item</th>
                                <th className={headClass}>Total Qty</th>
                                <th className={`${headClass} text-right`}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {permintaan.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data permintaan.
                                    </td>
                                </tr>
                            ) : (
                                permintaan.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm font-medium text-foreground">#{item.id}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nomor_nemo}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.tanggal_penyelesaian ? formatDate(item.tanggal_penyelesaian) : '-'}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.divisi}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.jumlah_item.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.total_qty.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/permintaan/${item.id}`}
                                                editHref={`/permintaan/${item.id}/edit`}
                                                onDelete={() => router.delete(`/permintaan/${item.id}`)}
                                                deleteMessage="Hapus permintaan ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={permintaan} baseUrl="/permintaan" />
            </div>
        </div>
    );
}
