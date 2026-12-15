import { Head, Link, router } from '@inertiajs/react';
import { FileText, Printer, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';
import { formatDate, formatRupiah } from '@/lib/utils';

interface Pengiriman {
    id: number;
    no_sjn: string;
    no_permintaan: string;
    tanggal: string;
    tanggal_kirim: string;
    jumlah_item: number;
    total_qty_kirim: number;
    total_nilai: number;
    pemenuhan: number | null;
}

interface Props {
    pengiriman: Paginator<Pengiriman>;
}

const headClass = 'px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground';

export default function Index({ pengiriman }: Props) {
    const [selected, setSelected] = useState<number[]>([]);
    const allSelected = pengiriman.data.length > 0 && pengiriman.data.every((item) => selected.includes(item.id));

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const toggleAll = () => {
        const pageIds = pengiriman.data.map((item) => item.id);

        setSelected((current) =>
            allSelected ? current.filter((id) => !pageIds.includes(id)) : Array.from(new Set([...current, ...pageIds])),
        );
    };

    const printSelected = () => {
        if (selected.length > 0) {
            router.get(`/pengiriman/cetak?ids=${selected.join(',')}`);
        }
    };

    return (
        <div className="space-y-6">
            <Head title="Daftar Pengiriman" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Pengiriman</h1>
                <div className="flex items-center gap-2">
                    <Button asChild variant="outline">
                        <Link href="/pengiriman/tagihan">
                            <FileText />
                            Tagihan &amp; BAKP
                        </Link>
                    </Button>
                    <Button variant="outline" onClick={printSelected} disabled={selected.length === 0}>
                        <Printer />
                        Cetak Terpilih ({selected.length})
                    </Button>
                    <Button asChild>
                        <Link href="/pengiriman/create">
                            <Plus />
                            Tambah Pengiriman
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-3 shadow-sm">
                <TableSearch placeholder="Cari No. SJN atau No. Memo..." />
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
                                        aria-label="Pilih semua pengiriman di halaman ini"
                                    />
                                </th>
                                <th className={headClass}>No SJN</th>
                                <th className={headClass}>No Memo</th>
                                <th className={headClass}>Tanggal</th>
                                <th className={headClass}>Tanggal Kirim</th>
                                <th className={headClass}>Jumlah Item</th>
                                <th className={headClass}>Total Qty Kirim</th>
                                <th className={headClass}>Total Nilai</th>
                                <th className={headClass}>Pemenuhan Permintaan</th>
                                <th className={`${headClass} text-right`}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {pengiriman.data.length === 0 ? (
                                <tr>
                                    <td colSpan={10} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data pengiriman.
                                    </td>
                                </tr>
                            ) : (
                                pengiriman.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2">
                                            <input
                                                type="checkbox"
                                                checked={selected.includes(item.id)}
                                                onChange={() => toggle(item.id)}
                                                aria-label={`Pilih ${item.no_sjn}`}
                                            />
                                        </td>
                                        <td className="px-3 py-2 text-sm font-medium text-foreground">{item.no_sjn}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.no_permintaan}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal_kirim)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.jumlah_item.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.total_qty_kirim.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatRupiah(item.total_nilai)}
                                        </td>
                                        <td className="px-3 py-2">
                                            {item.pemenuhan === null ? (
                                                <span className="text-sm text-muted-foreground">-</span>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                                                        <div
                                                            className="h-full rounded-full bg-primary transition-[width]"
                                                            style={{ width: `${item.pemenuhan}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-xs font-medium text-foreground">
                                                        {item.pemenuhan}%
                                                    </span>
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/pengiriman/${item.id}`}
                                                editHref={`/pengiriman/${item.id}/edit`}
                                                printViewHref={`/pengiriman/${item.id}`}
                                                onDelete={() => router.delete(`/pengiriman/${item.id}`)}
                                                deleteMessage="Hapus pengiriman ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={pengiriman} baseUrl="/pengiriman" />
            </div>
        </div>
    );
}
