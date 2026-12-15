import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { RowActions } from '@/components/ui/row-actions';

interface Atk {
    id: number;
    nama: string;
    kode: string;
    kategori: string;
    satuan: string;
    harga_satuan: number;
    stok_awal: number;
    stok_akhir: number;
    stok_minimal: number;
    satuan_pembelian: string | null;
    konversi: number;
    keterangan: string | null;
    aktif: boolean;
    created_at: string;
    updated_at: string;
}

interface Filters {
    q: string | null;
    kategori: string | null;
    aktif: boolean | null;
    per_page: number | null;
}

interface Props {
    atk: Paginator<Atk>;
    filters: Filters;
}

export default function Index({ atk, filters }: Props) {
    const applyFilters = (next: Partial<Filters>) => {
        const merged = { ...filters, ...next };
        router.get(
            '/atk',
            {
                q: merged.q ?? undefined,
                kategori: merged.kategori ?? undefined,
                aktif: merged.aktif === null ? undefined : merged.aktif,
                per_page: merged.per_page ?? undefined,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const paginationFilters = {
        q: filters.q ?? undefined,
        kategori: filters.kategori ?? undefined,
        aktif: filters.aktif === null ? undefined : filters.aktif,
    };

    return (
        <div className="space-y-6">
            <Head title="Daftar ATK" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar ATK</h1>
                <Button asChild>
                    <Link href="/atk/create">
                        <Plus />
                        Tambah ATK
                    </Link>
                </Button>
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="border-b p-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <input
                            type="text"
                            placeholder="Cari nama/kode..."
                            value={filters.q ?? ''}
                            onChange={(event) => applyFilters({ q: event.target.value })}
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <select
                            value={filters.kategori ?? ''}
                            onChange={(event) => applyFilters({ kategori: event.target.value || null })}
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">Semua Kategori</option>
                            <option value="Kertas">Kertas</option>
                            <option value="Alat Tulis">Alat Tulis</option>
                            <option value="Lemari">Lemari</option>
                        </select>
                        <select
                            value={filters.aktif === null ? '' : String(filters.aktif)}
                            onChange={(event) =>
                                applyFilters({
                                    aktif: event.target.value === '' ? null : event.target.value === 'true',
                                })
                            }
                            className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                            <option value="">Semua Status</option>
                            <option value="true">Aktif</option>
                            <option value="false">Tidak Aktif</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Kode
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Kategori
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Satuan
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Harga
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Stok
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
                            {atk.data.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data ATK.
                                    </td>
                                </tr>
                            ) : (
                                atk.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.kode}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.kategori}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.satuan}</td>
                                        <td className="px-3 py-2 text-right text-sm tabular-nums text-foreground">
                                            Rp {item.harga_satuan.toLocaleString('id-ID')}
                                        </td>
                                        <td className="px-3 py-2 text-right text-sm tabular-nums text-foreground">
                                            {item.stok_akhir.toLocaleString('id-ID')}
                                        </td>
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
                                                viewHref={`/atk/${item.id}`}
                                                editHref={`/atk/${item.id}/edit`}
                                                onDelete={() => router.delete(`/atk/${item.id}`)}
                                                deleteMessage="Hapus ATK ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={atk} baseUrl="/atk" filters={paginationFilters} />
            </div>
        </div>
    );
}
