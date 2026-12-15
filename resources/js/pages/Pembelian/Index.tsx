import { Head, Link, router } from '@inertiajs/react';
import { FileText, Printer, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate } from '@/lib/utils';

interface Pembelian {
    id: number;
    no_po: string;
    tanggal_po: string;
    nama_supplier: string;
    jumlah_item: number;
    total_qty_po: number;
}

interface Props {
    pembelian: Paginator<Pembelian>;
}

const headClass = 'px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

export default function Index({ pembelian }: Props) {
    const [selected, setSelected] = useState<number[]>([]);
    const allSelected = pembelian.data.length > 0 && pembelian.data.every((item) => selected.includes(item.id));

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const toggleAll = () => {
        const pageIds = pembelian.data.map((item) => item.id);

        setSelected((current) =>
            allSelected ? current.filter((id) => !pageIds.includes(id)) : Array.from(new Set([...current, ...pageIds])),
        );
    };

    const printSelected = () => {
        if (selected.length > 0) {
            router.get(`/pembelian/cetak?ids=${selected.join(',')}`);
        }
    };

    return (
        <div className="space-y-6">
            <Head title="Daftar Pembelian" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Pembelian</h1>
                <div className="flex items-center gap-2">
                    <Button asChild variant="outline">
                        <Link href="/pembelian/kasbon">
                            <FileText />
                            Cetak Kasbon
                        </Link>
                    </Button>
                    <Button variant="outline" onClick={printSelected} disabled={selected.length === 0}>
                        <Printer />
                        Cetak Terpilih ({selected.length})
                    </Button>
                    <Button asChild>
                        <Link href="/pembelian/create">
                            <Plus />
                            Tambah Pembelian
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari No. PO atau supplier..." />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className={`${headClass} w-10`}>
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={toggleAll}
                                        aria-label="Pilih semua pembelian di halaman ini"
                                    />
                                </th>
                                <th className={headClass}>No PO</th>
                                <th className={headClass}>Tanggal PO</th>
                                <th className={headClass}>Nama Supplier</th>
                                <th className={headClass}>Jumlah Item</th>
                                <th className={headClass}>Total Qty PO</th>
                                <th className={`${headClass} text-right`}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {pembelian.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data pembelian.
                                    </td>
                                </tr>
                            ) : (
                                pembelian.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2">
                                            <input
                                                type="checkbox"
                                                checked={selected.includes(item.id)}
                                                onChange={() => toggle(item.id)}
                                                aria-label={`Pilih ${item.no_po}`}
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-sm font-medium text-foreground">{item.no_po}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal_po)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_supplier}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.jumlah_item.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.total_qty_po.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/pembelian/${item.id}`}
                                                editHref={`/pembelian/${item.id}/edit`}
                                                printViewHref={`/pembelian/${item.id}`}
                                                onDelete={() => router.delete(`/pembelian/${item.id}`)}
                                                deleteMessage="Hapus pembelian ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={pembelian} baseUrl="/pembelian" />
            </div>
        </div>
    );
}
