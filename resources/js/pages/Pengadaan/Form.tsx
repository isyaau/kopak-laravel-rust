import { FormModal } from '@/components/layout/form-modal';
import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';

interface Atk {
    id: number;
    nama: string;
    kode: string;
    kategori: string;
    satuan: string;
    harga_satuan: number;
}

interface Penerima {
    id: number;
    nama: string;
    unit_kerja: string;
}

interface Item {
    atk_id: number;
    jumlah: number;
    harga_satuan: number;
    keterangan: string;
}

interface PengadaanForm {
    id?: number;
    no_surat: string;
    tanggal_pengajuan: string;
    no_pengadaan: string;
    tanggal_pengadaan: string | null;
    status: string;
    total_nilai: number;
    keterangan: string;
    pengaju_id: number;
    items?: Item[];
}

interface Props {
    pengadaan: PengadaanForm;
    atk_list: Atk[];
    penerima: Penerima[];
    items?: Item[];
    user?: { id: number; name: string };
}

export default function PengadaanForm({ pengadaan, atk_list, penerima, items: itemsProp }: Props) {
    const [items, setItems] = useState<Item[]>(itemsProp ?? []);

    const { data, setData, post, put, processing, transform } = useForm<PengadaanForm>({
        no_surat: pengadaan.no_surat ?? '',
        tanggal_pengajuan: pengadaan.tanggal_pengajuan ?? new Date().toISOString().split('T')[0],
        no_pengadaan: pengadaan.no_pengadaan ?? '',
        tanggal_pengadaan: pengadaan.tanggal_pengadaan ?? '',
        status: pengadaan.status ?? 'pending',
        total_nilai: pengadaan.total_nilai ?? 0,
        keterangan: pengadaan.keterangan ?? '',
        pengaju_id: pengadaan.pengaju_id ?? penerima[0]?.id ?? 0,
    });

    const addItem = () => {
        setItems([
            ...items,
            { atk_id: atk_list[0]?.id ?? 0, jumlah: 1, harga_satuan: atk_list[0]?.harga_satuan ?? 0, keterangan: '' },
        ]);
    };

    const removeItem = (index: number) => {
        const newItems = items.filter((_, i) => i !== index);
        setItems(newItems);
    };

    const updateItem = (index: number, field: keyof Item, value: any) => {
        const newItems = [...items];
        newItems[index] = { ...newItems[index], [field]: value };
        setItems(newItems);
    };

    const calculateTotal = () => {
        return items.reduce((sum, item) => sum + item.jumlah * item.harga_satuan, 0);
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        transform((form) => ({
            ...form,
            tanggal_pengadaan: form.tanggal_pengadaan || null,
            items,
        }));

        if (pengadaan.id) {
            put(`/pengadaan/${pengadaan.id}`);
        } else {
            post('/pengadaan');
        }
    };

    return (
        <FormModal
            footer={
                <>
                    <button
                        type="submit"
                        form="form-modal-form"
                        disabled={processing}
                        className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : pengadaan.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => (window.location.href = '/pengadaan')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={pengadaan.id ? 'Edit Pengadaan' : 'Tambah Pengadaan'} />

                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {pengadaan.id ? 'Edit Pengadaan' : 'Tambah Pengadaan'}
                    </h1>

                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        No. Surat *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.no_surat}
                                        onChange={(e) => setData('no_surat', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Pengajuan *
                                    </label>
                                    <input
                                        type="date"
                                        value={data.tanggal_pengajuan}
                                        onChange={(e) => setData('tanggal_pengajuan', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        No. Pengadaan
                                    </label>
                                    <input
                                        type="text"
                                        value={data.no_pengadaan}
                                        onChange={(e) => setData('no_pengadaan', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Pengadaan
                                    </label>
                                    <input
                                        type="date"
                                        value={data.tanggal_pengadaan ?? ''}
                                        onChange={(e) => setData('tanggal_pengadaan', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Pengaju *</label>
                                <select
                                    value={data.pengaju_id}
                                    onChange={(e) => setData('pengaju_id', Number(e.target.value))}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                >
                                    {penerima.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.nama} - {p.unit_kerja}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Keterangan</label>
                                <textarea
                                    value={data.keterangan}
                                    onChange={(e) => setData('keterangan', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    rows={3}
                                />
                            </div>

                            <div>
                                <div className="flex justify-between items-center mb-4">
                                    <h3 className="text-lg font-medium">Item Pengadaan</h3>
                                    <button
                                        type="button"
                                        onClick={addItem}
                                        className="px-4 py-2 text-sm bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200"
                                    >
                                        + Tambah Item
                                    </button>
                                </div>

                                {items.length > 0 ? (
                                    <div className="space-y-4">
                                        {items.map((item, index) => (
                                            <div key={index} className="border rounded-lg p-4 bg-muted/50">
                                                <div className="grid grid-cols-4 gap-4 items-center">
                                                    <div className="col-span-2">
                                                        <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                            ATK
                                                        </label>
                                                        <select
                                                            value={item.atk_id}
                                                            onChange={(e) =>
                                                                updateItem(index, 'atk_id', Number(e.target.value))
                                                            }
                                                            className="w-full px-3 py-2 border rounded-md"
                                                        >
                                                            {atk_list.map((atk) => (
                                                                <option key={atk.id} value={atk.id}>
                                                                    {atk.nama} ({atk.kode})
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                            Jumlah
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item.jumlah}
                                                            onChange={(e) =>
                                                                updateItem(index, 'jumlah', Number(e.target.value))
                                                            }
                                                            className="w-full px-3 py-2 border rounded-md"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-medium text-muted-foreground mb-1">
                                                            Harga
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item.harga_satuan}
                                                            onChange={(e) =>
                                                                updateItem(
                                                                    index,
                                                                    'harga_satuan',
                                                                    Number(e.target.value),
                                                                )
                                                            }
                                                            className="w-full px-3 py-2 border rounded-md"
                                                        />
                                                    </div>
                                                    <div className="text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => removeItem(index)}
                                                            className="text-destructive hover:text-red-800 text-sm"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-muted-foreground text-sm">Belum ada item.</p>
                                )}

                                <div className="mt-4 text-right">
                                    <div className="text-lg font-medium">
                                        Total: Rp {calculateTotal().toLocaleString('id-ID')}
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
