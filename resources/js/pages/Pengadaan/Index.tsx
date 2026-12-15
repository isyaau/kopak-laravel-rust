import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';
import { formatDate } from '@/lib/utils';

interface Pengadaan {
    id: number;
    no_surat: string;
    tanggal_pengajuan: string;
    tanggal_disetujui: string | null;
    no_pengadaan: string | null;
    tanggal_pengadaan: string | null;
    status: string;
    total_nilai: number;
    keterangan: string | null;
    pengaju: { id: number; nama: string; unit_kerja: string };
    created_at: string;
    updated_at: string;
}

interface Filters {
    status: string | null;
    tanggal_from: string | null;
    tanggal_to: string | null;
    per_page: number | null;
}

interface Props {
    pengadaans: Paginator<Pengadaan>;
    filters: Filters;
}

const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    disetujui: 'bg-blue-100 text-blue-800',
    ditolak: 'bg-red-100 text-red-800',
    diproses: 'bg-green-100 text-green-800',
    selesai: 'bg-secondary text-secondary-foreground',
};

export default function Index({ pengadaans, filters }: Props) {
    const applyFilters = (next: Partial<Filters>) => {
        const merged = { ...filters, ...next };
        router.get(
            '/pengadaan',
            {
                status: merged.status ?? undefined,
                tanggal_from: merged.tanggal_from ?? undefined,
                tanggal_to: merged.tanggal_to ?? undefined,
                per_page: merged.per_page ?? undefined,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const paginationFilters = {
        status: filters.status ?? undefined,
        tanggal_from: filters.tanggal_from ?? undefined,
        tanggal_to: filters.tanggal_to ?? undefined,
    };

    return (
        <div className="space-y-6">
            <Head title="Daftar Pengadaan" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Pengadaan</h1>
                <Button asChild>
                    <Link href="/pengadaan/create">
                        <Plus />
                        Tambah Pengadaan
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="border-b p-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <select
                            value={filters.status ?? ''}
                            onChange={(event) => applyFilters({ status: event.target.value || null })}
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">Semua Status</option>
                            <option value="pending">Pending</option>
                            <option value="disetujui">Disetujui</option>
                            <option value="ditolak">Ditolak</option>
                            <option value="diproses">Diproses</option>
                            <option value="selesai">Selesai</option>
                        </select>
                        <input
                            type="date"
                            value={filters.tanggal_from ?? ''}
                            onChange={(event) => applyFilters({ tanggal_from: event.target.value || null })}
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            placeholder="Tanggal dari"
                        />
                        <input
                            type="date"
                            value={filters.tanggal_to ?? ''}
                            onChange={(event) => applyFilters({ tanggal_to: event.target.value || null })}
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            placeholder="Tanggal sampai"
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    No. Surat
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Tanggal Pengajuan
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Pengaju
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Status
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Total Nilai
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {pengadaans.data.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data pengadaan.
                                    </td>
                                </tr>
                            ) : (
                                pengadaans.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.no_surat}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {formatDate(item.tanggal_pengajuan)}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">
                                            {item.pengaju?.nama} - {item.pengaju?.unit_kerja}
                                        </td>
                                        <td className="px-3 py-2">
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs ${
                                                    statusColors[item.status] ??
                                                    'bg-secondary text-secondary-foreground'
                                                }`}
                                            >
                                                {item.status}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2 text-right text-sm tabular-nums text-foreground">
                                            Rp {item.total_nilai.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/pengadaan/${item.id}`}
                                                editHref={`/pengadaan/${item.id}/edit`}
                                                onDelete={() => router.delete(`/pengadaan/${item.id}`)}
                                                deleteMessage="Hapus pengadaan ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={pengadaans} baseUrl="/pengadaan" filters={paginationFilters} />
            </div>
        </div>
    );
}
