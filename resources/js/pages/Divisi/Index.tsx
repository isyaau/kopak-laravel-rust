import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { ExcelActions, type ImportGuide } from '@/components/ui/excel-actions';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

const importGuide: ImportGuide = {
    title: 'Panduan Import Divisi',
    description: 'Setiap baris pada template akan menjadi satu divisi baru.',
    columns: [
        {
            name: 'Nama Divisi',
            required: true,
            description: 'Nama divisi, maksimal 255 karakter.',
            example: 'Divisi Umum',
        },
        {
            name: 'Instansi',
            required: false,
            description: 'Nama instansi terkait. Kosongkan bila tidak ada.',
            example: 'Koperasi Kopinka',
        },
    ],
    tips: ['Baris yang kolom Nama Divisi-nya kosong akan dilewati.', 'Jangan mengubah baris header template.'],
};

interface Divisi {
    id: number;
    nama_divisi: string;
    instansi: string | null;
}

interface Props {
    divisi: Paginator<Divisi>;
}

export default function Index({ divisi }: Props) {
    return (
        <div className="space-y-6">
            <Head title="Daftar Divisi" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Daftar Divisi</h1>
                <Button asChild>
                    <Link href="/divisi/create">
                        <Plus />
                        Tambah Divisi
                    </Link>
                </Button>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <TableSearch placeholder="Cari nama divisi..." />
                <ExcelActions baseUrl="/divisi" guide={importGuide} />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    ID
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Nama Divisi
                                </th>
                                <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Instansi
                                </th>
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {divisi.data.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data divisi.
                                    </td>
                                </tr>
                            ) : (
                                divisi.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm text-foreground">{item.id}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.nama_divisi}</td>
                                        <td className="px-3 py-2 text-sm text-foreground">{item.instansi || '-'}</td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/divisi/${item.id}`}
                                                editHref={`/divisi/${item.id}/edit`}
                                                onDelete={() => router.delete(`/divisi/${item.id}`)}
                                                deleteMessage="Hapus divisi ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={divisi} baseUrl="/divisi" />
            </div>
        </div>
    );
}
