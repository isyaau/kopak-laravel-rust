import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { ExcelActions, type ImportGuide } from '@/components/ui/excel-actions';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

const importGuide: ImportGuide = {
    title: 'Panduan Import Supplier',
    description: 'Setiap baris pada template akan menjadi satu supplier baru.',
    columns: [
        {
            name: 'Nama Supplier',
            required: true,
            description: 'Nama supplier, maksimal 255 karakter.',
            example: 'Toko Sumber Rejeki',
        },
        {
            name: 'Nama Perusahaan',
            required: false,
            description: 'Nama badan usaha supplier, maksimal 255 karakter.',
            example: 'PT Sumber Rejeki',
        },
        {
            name: 'Alamat',
            required: false,
            description: 'Alamat lengkap, maksimal 500 karakter.',
            example: 'Jl. Pahlawan No. 10, Madiun',
        },
        {
            name: 'Telepon',
            required: false,
            description: 'Nomor telepon, maksimal 15 karakter.',
            example: '0351-123456',
        },
    ],
    tips: [
        'Baris yang kolom Nama Supplier-nya kosong akan dilewati.',
        'Format kolom Telepon sebagai teks agar angka 0 di depan tidak hilang.',
    ],
};

interface Supplier {
    id: number;
    nama_supplier: string;
    nama_perusahaan: string;
    alamat: string;
    telepon: string;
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
                    <Link href="/supplier/create">
                        <Plus />
                        Tambah Supplier
                    </Link>
                </Button>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <TableSearch placeholder="Cari supplier, perusahaan, telepon..." />
                <ExcelActions baseUrl="/supplier" guide={importGuide} />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama Supplier
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Perusahaan
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Telepon
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Alamat
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {suppliers.data.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data supplier.
                                    </td>
                                </tr>
                            ) : (
                                suppliers.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_supplier}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_perusahaan}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.telepon}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.alamat}</td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/supplier/${item.id}`}
                                                editHref={`/supplier/${item.id}/edit`}
                                                onDelete={() => router.delete(`/supplier/${item.id}`)}
                                                deleteMessage="Hapus supplier ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={suppliers} baseUrl="/supplier" />
            </div>
        </div>
    );
}
