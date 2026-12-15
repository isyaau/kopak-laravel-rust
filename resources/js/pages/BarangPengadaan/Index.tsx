import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';

import { formatRupiah } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DataTablePagination, type Paginator } from '@/components/ui/data-table-pagination';
import { ExcelActions, type ImportGuide } from '@/components/ui/excel-actions';
import { RowActions } from '@/components/ui/row-actions';
import { TableSearch } from '@/components/ui/table-search';

interface BarangPengadaan {
    id: number;
    kode_barang: string;
    id_kategori: number;
    id_spk: number | null;
    jenis_barang: string;
    nama_barang: string;
    satuan: string;
    harga_kontrak: number;
    harga_max_pengadaan: number;
}

interface Kategori {
    id: number;
    nama_kategori: string;
}

interface Spk {
    id: number;
    no_spk: string;
}

interface Props {
    barang_pengadaan: Paginator<BarangPengadaan>;
    kategori: Kategori[];
    spk: Spk[];
}

const importGuide: ImportGuide = {
    title: 'Panduan Import Barang Pengadaan',
    description: 'Isi template sesuai aturan kolom di bawah agar seluruh baris berhasil diimpor.',
    columns: [
        {
            name: 'Kode Barang',
            required: true,
            description: 'Kode unik barang, maksimal 50 karakter.',
            example: 'ATK-001',
        },
        {
            name: 'Kategori',
            required: true,
            description: 'Isi kode atau nama kategori yang sudah terdaftar (tidak peka huruf besar/kecil).',
            example: 'ATK',
        },
        {
            name: 'Kode SPK',
            required: false,
            description: 'Isi No. SPK, bukan ID. Kosongkan bila barang tidak terkait SPK. Nomor harus sudah terdaftar.',
            example: 'SPK-001/2026',
        },
        {
            name: 'Jenis Barang',
            required: true,
            description: 'Jenis atau kelompok barang, maksimal 50 karakter.',
            example: 'Alat Tulis',
        },
        {
            name: 'Nama Barang',
            required: true,
            description: 'Nama lengkap barang, maksimal 255 karakter.',
            example: 'Pulpen Gel Hitam',
        },
        {
            name: 'Satuan',
            required: true,
            description: 'Satuan barang.',
            example: 'Pcs',
        },
        {
            name: 'Harga Kontrak',
            required: true,
            description: 'Angka saja tanpa “Rp”, titik, atau koma.',
            example: '25000',
        },
        {
            name: 'Harga Max Pengadaan',
            required: true,
            description: 'Angka saja tanpa “Rp”, titik, atau koma.',
            example: '30000',
        },
    ],
    tips: [
        'Gunakan sheet pertama dan jangan mengubah baris header.',
        'Baris yang kolom Kode Barang dan Nama Barang-nya kosong akan dilewati.',
        'Jika ada baris bermasalah, import berhenti di baris tersebut dan pesan menyebutkan nomor barisnya.',
        'Pastikan kategori dan SPK sudah dibuat sebelum import.',
    ],
};

export default function Index({ barang_pengadaan, kategori, spk }: Props) {
    const kategoriName = (id: number) => kategori.find((item) => item.id === id)?.nama_kategori ?? '-';
    const spkNumber = (id: number | null) => spk.find((item) => item.id === id)?.no_spk ?? '-';

    return (
        <div className="space-y-6">
            <Head title="Barang Pengadaan" />
            <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-semibold tracking-tight">Barang Pengadaan</h1>
                <Button asChild>
                    <Link href="/barang-pengadaan/create">
                        <Plus />
                        Tambah Barang
                    </Link>
                </Button>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border bg-card p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <TableSearch placeholder="Cari kode, nama, jenis barang..." />
                <ExcelActions baseUrl="/barang-pengadaan" guide={importGuide} />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-border">
                        <thead className="bg-muted/50">
                            <tr>
                                {[
                                    'Kode',
                                    'Nama Barang',
                                    'Kategori',
                                    'SPK',
                                    'Jenis',
                                    'Satuan',
                                    'Harga Kontrak',
                                    'Harga Max',
                                ].map((heading) => (
                                    <th
                                        key={heading}
                                        className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                                    >
                                        {heading}
                                    </th>
                                ))}
                                <th className="px-3 py-2 text-right text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    Aksi
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {barang_pengadaan.data.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted-foreground">
                                        Belum ada data barang pengadaan.
                                    </td>
                                </tr>
                            ) : (
                                barang_pengadaan.data.map((item) => (
                                    <tr key={item.id} className="transition-colors hover:bg-muted/50">
                                        <td className="px-3 py-2 text-sm">{item.kode_barang}</td>
                                        <td className="px-3 py-2 text-sm">{item.nama_barang}</td>
                                        <td className="px-3 py-2 text-sm">{kategoriName(item.id_kategori)}</td>
                                        <td className="px-3 py-2 text-sm">{spkNumber(item.id_spk)}</td>
                                        <td className="px-3 py-2 text-sm">{item.jenis_barang}</td>
                                        <td className="px-3 py-2 text-sm">{item.satuan}</td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            {formatRupiah(item.harga_kontrak)}
                                        </td>
                                        <td className="px-3 py-2 text-sm tabular-nums">
                                            {formatRupiah(item.harga_max_pengadaan)}
                                        </td>
                                        <td className="px-3 py-2">
                                            <RowActions
                                                viewHref={`/barang-pengadaan/${item.id}`}
                                                editHref={`/barang-pengadaan/${item.id}/edit`}
                                                onDelete={() => router.delete(`/barang-pengadaan/${item.id}`)}
                                                deleteMessage="Hapus barang pengadaan ini?"
                                            />
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                <DataTablePagination paginator={barang_pengadaan} baseUrl="/barang-pengadaan" />
            </div>
        </div>
    );
}
