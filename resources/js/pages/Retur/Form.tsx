import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Barang {
    id: number;
    kode_barang: string;
    kode_barang_kontrak: string | null;
    nama_barang: string;
    satuan: string;
}

interface DetailItem {
    kode_barang_kontrak: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    harga_kontrak: number;
    qty_retur: number;
}

interface ReturForm {
    id?: number;
    no_permintaan: string;
    tanggal: string;
    no_retur: string;
    tanggal_ambil: string;
}

interface Props {
    retur: ReturForm;
    barang: Barang[];
    detail?: {
        kode_barang_kontrak: string;
        kode_barang: string;
        nama_barang: string;
        satuan: string;
        harga_kontrak: number;
        qty_retur: number;
    }[];
}

const inputClass =
    'h-9 w-full rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const cellInputClass =
    'h-8 w-full min-w-24 rounded-md border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Form({ retur, barang, detail }: Props) {
    const { data, setData, post, put, processing } = useForm({
        retur: {
            no_permintaan: retur.no_permintaan ?? '',
            tanggal: retur.tanggal ?? '',
            no_retur: retur.no_retur ?? '',
            tanggal_ambil: retur.tanggal_ambil ?? '',
        },
        items: (detail ?? []).map((d) => ({
            kode_barang_kontrak: d.kode_barang_kontrak ?? '',
            kode_barang: d.kode_barang ?? '',
            nama_barang: d.nama_barang ?? '',
            satuan: d.satuan ?? '',
            harga_kontrak: d.harga_kontrak ?? 0,
            qty_retur: d.qty_retur ?? 0,
        })) as DetailItem[],
    });

    const setRetur = (field: keyof typeof data.retur, value: string) => {
        setData('retur', { ...data.retur, [field]: value });
    };

    const addItem = () => {
        setData('items', [
            ...data.items,
            {
                kode_barang_kontrak: '',
                kode_barang: '',
                nama_barang: '',
                satuan: '',
                harga_kontrak: 0,
                qty_retur: 1,
            },
        ]);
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

    const applyBarang = (index: number, id: number) => {
        const b = barang.find((x) => x.id === id);
        if (b) {
            const items = [...data.items];
            items[index] = {
                ...items[index],
                kode_barang: b.kode_barang,
                kode_barang_kontrak: b.kode_barang_kontrak ?? b.kode_barang,
                nama_barang: b.nama_barang,
                satuan: b.satuan,
            };
            setData('items', items);
        }
    };

    const totalRetur = data.items.reduce((sum, item) => sum + (Number(item.qty_retur) || 0), 0);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (retur.id) {
            put(`/retur/${retur.id}`);
        } else {
            post('/retur');
        }
    };

    return (
        <FormModal
            footer={
                <>
                    <Button type="submit" form="form-modal-form" disabled={processing}>
                        {processing ? 'Menyimpan...' : retur.id ? 'Update' : 'Simpan'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => router.get('/retur')}>
                        Batal
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={retur.id ? 'Edit Retur' : 'Tambah Retur'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {retur.id ? 'Edit Retur' : 'Tambah Retur'}
                    </h1>
                    <form id="form-modal-form" onSubmit={submit} className="space-y-6">
                        <div className="rounded-xl border bg-card shadow-sm p-6 space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    No. Permintaan *
                                </label>
                                <input
                                    type="text"
                                    value={data.retur.no_permintaan}
                                    onChange={(e) => setRetur('no_permintaan', e.target.value)}
                                    className={inputClass}
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Tanggal *</label>
                                    <input
                                        type="date"
                                        value={data.retur.tanggal}
                                        onChange={(e) => setRetur('tanggal', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Ambil *
                                    </label>
                                    <input
                                        type="date"
                                        value={data.retur.tanggal_ambil}
                                        onChange={(e) => setRetur('tanggal_ambil', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">No. Retur *</label>
                                <input
                                    type="text"
                                    value={data.retur.no_retur}
                                    onChange={(e) => setRetur('no_retur', e.target.value)}
                                    className={inputClass}
                                    required
                                />
                            </div>
                        </div>

                        <div className="rounded-xl border bg-card shadow-sm p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                    <h2 className="text-lg font-semibold">Detail Retur</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {data.items.length} baris · total qty retur {totalRetur}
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
                                                <TableHead className="min-w-48">Barang</TableHead>
                                                <TableHead className="min-w-32">Kode Kontrak</TableHead>
                                                <TableHead className="min-w-32">Kode Barang</TableHead>
                                                <TableHead className="min-w-44">Nama Barang</TableHead>
                                                <TableHead className="min-w-24">Satuan</TableHead>
                                                <TableHead className="min-w-32 text-right">Harga Kontrak</TableHead>
                                                <TableHead className="w-24">Qty Retur</TableHead>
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
                                                            options={barang.map((b) => ({
                                                                value: String(b.id),
                                                                label: `${b.kode_barang} - ${b.nama_barang}`,
                                                                keywords: b.nama_barang,
                                                            }))}
                                                            value={
                                                                barang.find((b) => b.kode_barang === item.kode_barang)
                                                                    ? String(
                                                                          barang.find(
                                                                              (b) => b.kode_barang === item.kode_barang,
                                                                          )?.id,
                                                                      )
                                                                    : ''
                                                            }
                                                            onChange={(value) => applyBarang(index, Number(value))}
                                                            placeholder="Cari barang..."
                                                            searchPlaceholder="Ketik kode atau nama barang..."
                                                            emptyText="Barang tidak ditemukan."
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.kode_barang_kontrak}
                                                            onChange={(e) =>
                                                                updateItem(index, 'kode_barang_kontrak', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.kode_barang}
                                                            onChange={(e) =>
                                                                updateItem(index, 'kode_barang', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.nama_barang}
                                                            onChange={(e) =>
                                                                updateItem(index, 'nama_barang', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.satuan}
                                                            onChange={(e) =>
                                                                updateItem(index, 'satuan', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item.harga_kontrak}
                                                            onChange={(e) =>
                                                                updateItem(
                                                                    index,
                                                                    'harga_kontrak',
                                                                    Number(e.target.value),
                                                                )
                                                            }
                                                            className={`${cellInputClass} text-right tabular-nums`}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            value={item.qty_retur}
                                                            onChange={(e) =>
                                                                updateItem(index, 'qty_retur', Number(e.target.value))
                                                            }
                                                            className={cellInputClass}
                                                            required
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
