import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { ExcelActions, type ImportGuide } from '@/components/ui/excel-actions';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

const importGuide: ImportGuide = {
    title: 'Panduan Import Barang Vendor',
    description: 'Setiap baris pada template akan menjadi satu barang vendor baru dengan kode otomatis.',
    columns: [
        {
            name: 'Kode Barang Kontrak',
            required: false,
            description: 'Kode barang pada master pengadaan, bila barang ini terhubung ke kontrak.',
            example: 'ATK-001',
        },
        {
            name: 'Nama Barang',
            required: true,
            description: 'Nama barang vendor.',
            example: 'Pulpen Gel Hitam',
        },
        {
            name: 'Satuan',
            required: true,
            description: 'Satuan barang.',
            example: 'Pcs',
        },
        {
            name: 'Stok',
            required: true,
            description: 'Jumlah stok awal, harus berupa angka.',
            example: '100',
        },
        {
            name: 'Status Barang',
            required: true,
            description: 'Isi “Utama”, “Alternatif”, atau “Varian”.',
            example: 'Utama',
        },
        {
            name: 'Keterangan',
            required: false,
            description: 'Catatan tambahan bila diperlukan.',
            example: 'Barang fast moving',
        },
    ],
    tips: [
        'Baris yang kolom Nama Barang-nya kosong akan dilewati.',
        'Kode Barang (BV-xxx) dibuat otomatis oleh sistem.',
        'Status Barang selain “Utama”, “Alternatif”, atau “Varian” akan menolak import.',
        'Satu barang pengadaan hanya boleh memiliki satu barang vendor Utama.',
    ],
};

interface BarangVendor {
    id: number;
    kode_barang: string;
    kode_barang_kontrak: string | null;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
    keterangan: string | null;
}

interface Props {
    barang_vendor: Paginator<BarangVendor>;
}

export default function Index({ barang_vendor }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Barang Vendor" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Barang Vendor</h1>
                <Button asChild>
                    <Link href="/barang-vendor/create">
                        <Plus />
                        Tambah Barang
                    </Link>
                </Button>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <TableSearch placeholder="Cari kode, nama, status barang..." />
                <ExcelActions baseUrl="/barang-vendor" guide={importGuide} />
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
                                    Kode Barang Pengadaan
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Satuan
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Stok
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Status
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {barang_vendor.data.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data barang vendor.
                                    </td>
                                </tr>
                            ) : (
                                barang_vendor.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.kode_barang}</td>
                                        <td className="px-3 py-2 text-sm text-muted-foreground">
                                            {item.kode_barang_kontrak ?? '-'}
                                        </td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_barang}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.satuan}</td>
                                        <td className="px-3 py-2 text-right text-sm tabular-nums text-foreground">
                                            {item.stok}
                                        </td>
                                        <td className="px-3 py-2">
                                            <span
                                                className={`rounded-full px-2 py-1 text-xs ${
                                                    item.status_barang === 'Utama'
                                                        ? 'bg-green-100 text-green-800'
                                                        : 'bg-amber-100 text-amber-800'
                                                }`}
                                            >
                                                {item.status_barang}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/barang-vendor/${item.id}`}
                                                editHref={`/barang-vendor/${item.id}/edit`}
                                                onDelete={() => router.delete(`/barang-vendor/${item.id}`)}
                                                deleteMessage="Hapus barang ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={barang_vendor} baseUrl="/barang-vendor" />
            </div>
        </div>
    );
}
