import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { previewMemoNumber } from '@/lib/nomor';

interface Divisi {
    id: number;
    nama_divisi: string;
}

interface BarangPengadaan {
    id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
}

interface DetailItem {
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    qty: number;
    keterangan: string;
}

interface PermintaanForm {
    id?: number;
    nomor_nemo: string;
    tanggal: string;
    tanggal_penyelesaian: string;
    id_divisi: number;
}

interface Props {
    permintaan: PermintaanForm;
    divisi: Divisi[];
    barang_pengadaan: BarangPengadaan[];
    next_no_memo_sequence: number;
    detail?: {
        kode_barang: string;
        nama_barang: string;
        satuan: string;
        qty: number;
        keterangan: string | null;
    }[];
}

const inputClass =
    'h-9 w-full rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const cellInputClass =
    'h-8 w-full min-w-28 rounded-md border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Form({ permintaan, divisi, barang_pengadaan, next_no_memo_sequence, detail }: Props) {
    const initialMemoSequence = permintaan.id
        ? (/^(?:MEMO|NEMO)-(\d+)/.exec(permintaan.nomor_nemo ?? '')?.[1] ?? String(next_no_memo_sequence))
        : String(next_no_memo_sequence);

    const { data, setData, post, put, processing, errors } = useForm({
        permintaan: {
            nomor_nemo: permintaan.nomor_nemo ?? '',
            no_memo_sequence: initialMemoSequence,
            tanggal: permintaan.tanggal ?? '',
            tanggal_penyelesaian: permintaan.tanggal_penyelesaian ?? '',
            id_divisi: permintaan.id_divisi ?? 0,
        },
        items: (detail ?? []).map((d) => ({
            kode_barang: d.kode_barang ?? '',
            nama_barang: d.nama_barang ?? '',
            satuan: d.satuan ?? '',
            qty: d.qty ?? 0,
            keterangan: d.keterangan ?? '',
        })) as DetailItem[],
    });

    const setPermintaan = (field: keyof typeof data.permintaan, value: string | number) => {
        setData('permintaan', { ...data.permintaan, [field]: value });
    };

    const addItem = () => {
        setData('items', [...data.items, { kode_barang: '', nama_barang: '', satuan: '', qty: 1, keterangan: '' }]);
    };

    const removeItem = (index: number) => {
        setData(
            'items',
            data.items.filter((_, i) => i !== index),
        );
    };

    const updateItem = (index: number, field: keyof DetailItem, value: string | number) => {
        const items = [...data.items];
        items[index] = { ...items[index], [field]: value };
        setData('items', items);
    };

    const applyBarang = (index: number, kode: string) => {
        const barang = barang_pengadaan.find((b) => b.kode_barang === kode);
        if (barang) {
            const items = [...data.items];
            items[index] = {
                ...items[index],
                kode_barang: barang.kode_barang,
                nama_barang: barang.nama_barang,
                satuan: barang.satuan,
            };
            setData('items', items);
        } else {
            updateItem(index, 'kode_barang', kode);
        }
    };

    const totalQty = data.items.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
    const previewMemo = previewMemoNumber(data.permintaan.no_memo_sequence, data.permintaan.tanggal);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.permintaan.id_divisi) {
            toast.error('Pilih divisi terlebih dahulu.');
            return;
        }

        if (permintaan.id) {
            put(`/permintaan/${permintaan.id}`);
        } else {
            post('/permintaan');
        }
    };

    return (
        <FormModal
            footer={
                <>
                    <Button type="submit" form="form-modal-form" disabled={processing}>
                        {processing ? 'Menyimpan...' : permintaan.id ? 'Update' : 'Simpan'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => router.get('/permintaan')}>
                        Batal
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={permintaan.id ? 'Edit Permintaan' : 'Tambah Permintaan'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {permintaan.id ? 'Edit Permintaan' : 'Tambah Permintaan'}
                    </h1>
                    <form id="form-modal-form" onSubmit={submit} className="space-y-6">
                        <div className="rounded-xl border bg-card shadow-sm p-6 space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Nomor Urut Memo
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={data.permintaan.no_memo_sequence}
                                        onChange={(e) => setPermintaan('no_memo_sequence', e.target.value)}
                                        placeholder="Otomatis"
                                        className={inputClass}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Boleh diubah, tetapi nomor harus unik.
                                    </p>
                                    {errors['permintaan.no_memo_sequence'] && (
                                        <p className="mt-1 text-xs text-destructive">
                                            {errors['permintaan.no_memo_sequence']}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        No. Permintaan
                                    </label>
                                    <input
                                        type="text"
                                        value={previewMemo}
                                        readOnly
                                        className={`${inputClass} bg-muted font-medium text-foreground`}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Pratinjau otomatis. Nomor urut berikutnya: {next_no_memo_sequence}.
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Divisi *</label>
                                    <SearchableSelect
                                        options={divisi.map((d) => ({
                                            value: String(d.id),
                                            label: d.nama_divisi,
                                            keywords: d.nama_divisi,
                                        }))}
                                        value={data.permintaan.id_divisi ? String(data.permintaan.id_divisi) : ''}
                                        onChange={(value) => value && setPermintaan('id_divisi', Number(value))}
                                        placeholder="Cari divisi..."
                                        searchPlaceholder="Ketik nama divisi..."
                                        emptyText="Divisi tidak ditemukan."
                                        className="h-9"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Tanggal *</label>
                                    <input
                                        type="date"
                                        value={data.permintaan.tanggal}
                                        onChange={(e) => setPermintaan('tanggal', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Penyelesaian
                                    </label>
                                    <input
                                        type="date"
                                        value={data.permintaan.tanggal_penyelesaian}
                                        onChange={(e) => setPermintaan('tanggal_penyelesaian', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border bg-card shadow-sm p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                    <h2 className="text-lg font-semibold">Detail Barang</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {data.items.length} baris · total qty {totalQty}
                                    </p>
                                </div>
                                <Button type="button" size="sm" onClick={addItem}>
                                    <Plus />
                                    Tambah Barang
                                </Button>
                            </div>

                            {data.items.length === 0 ? (
                                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                                    Belum ada barang. Klik "Tambah Barang" untuk mulai.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-10">#</TableHead>
                                                <TableHead className="min-w-60">Barang Pengadaan</TableHead>
                                                <TableHead className="min-w-48">Nama Barang</TableHead>
                                                <TableHead className="min-w-28">Satuan</TableHead>
                                                <TableHead className="w-24">Qty</TableHead>
                                                <TableHead className="min-w-44">Keterangan</TableHead>
                                                <TableHead className="w-16 text-right">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {data.items.map((item, index) => (
                                                <TableRow key={index}>
                                                    <TableCell className="text-sm text-muted-foreground">
                                                        {index + 1}
                                                    </TableCell>
                                                    <TableCell>
                                                        <SearchableSelect
                                                            options={barang_pengadaan.map((b) => ({
                                                                value: b.kode_barang,
                                                                label: `${b.kode_barang} - ${b.nama_barang}`,
                                                                keywords: `${b.nama_barang} ${b.satuan}`,
                                                            }))}
                                                            value={item.kode_barang}
                                                            onChange={(value) => applyBarang(index, value)}
                                                            placeholder="Cari kode atau nama barang pengadaan..."
                                                            searchPlaceholder="Ketik kode atau nama barang..."
                                                            emptyText="Barang pengadaan tidak ditemukan."
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className="block px-1 text-sm">
                                                            {item.nama_barang || (
                                                                <span className="text-muted-foreground">
                                                                    Pilih barang dulu
                                                                </span>
                                                            )}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className="block px-1 text-sm text-muted-foreground">
                                                            {item.satuan || '-'}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            value={item.qty}
                                                            onChange={(e) =>
                                                                updateItem(index, 'qty', Number(e.target.value))
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.keterangan}
                                                            onChange={(e) =>
                                                                updateItem(index, 'keterangan', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => removeItem(index)}
                                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            title="Hapus baris"
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </FormModal>
    );
}
