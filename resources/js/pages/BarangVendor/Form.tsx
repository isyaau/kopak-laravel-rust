import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

import { SearchableSelect, type SearchableOption } from '@/components/ui/searchable-select';

interface BarangVendorForm {
    kode_barang_kontrak: string;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
    keterangan: string;
}

interface BarangPengadaanOption {
    id: number;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
}

interface Props {
    barang: BarangVendorForm & { id?: number };
    barang_pengadaan: BarangPengadaanOption[];
}

export default function Form({ barang, barang_pengadaan }: Props) {
    const { data, setData, post, put, processing } = useForm<BarangVendorForm>({
        kode_barang_kontrak: barang.kode_barang_kontrak ?? '',
        nama_barang: barang.nama_barang ?? '',
        satuan: barang.satuan ?? '',
        stok: barang.stok ?? 0,
        status_barang: barang.status_barang ?? 'Utama',
        keterangan: barang.keterangan ?? '',
    });

    const kontrakOptions: SearchableOption[] = barang_pengadaan.map((item) => ({
        value: item.kode_barang,
        label: `${item.kode_barang} - ${item.nama_barang}`,
        keywords: `${item.nama_barang} ${item.satuan}`,
    }));

    const pilihKontrak = (kode: string) => {
        const pengadaan = barang_pengadaan.find((item) => item.kode_barang === kode);
        setData((current) => ({
            ...current,
            kode_barang_kontrak: kode,
            nama_barang: pengadaan?.nama_barang ?? current.nama_barang,
            satuan: pengadaan?.satuan ?? current.satuan,
        }));
    };

    if (data.kode_barang_kontrak && !kontrakOptions.some((option) => option.value === data.kode_barang_kontrak)) {
        kontrakOptions.unshift({
            value: data.kode_barang_kontrak,
            label: `${data.kode_barang_kontrak} - (tidak ditemukan)`,
        });
    }

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (barang.id) {
            put(`/barang-vendor/${barang.id}`);
        } else {
            post('/barang-vendor');
        }
    };

    const inputClass = 'w-full px-3 py-2 border rounded-md';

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
                        {processing ? 'Menyimpan...' : barang.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/barang-vendor')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={barang.id ? 'Edit Barang Vendor' : 'Tambah Barang Vendor'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {barang.id ? 'Edit Barang Vendor' : 'Tambah Barang Vendor'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Kode Kontrak
                                    </label>
                                    <SearchableSelect
                                        options={kontrakOptions}
                                        value={data.kode_barang_kontrak}
                                        onChange={(value) => pilihKontrak(value)}
                                        placeholder="Pilih kode & nama barang"
                                        searchPlaceholder="Cari kode atau nama barang..."
                                        emptyText="Barang pengadaan tidak ditemukan."
                                        className="h-[2.375rem]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Status *</label>
                                    <select
                                        value={data.status_barang}
                                        onChange={(e) => setData('status_barang', e.target.value)}
                                        className={inputClass}
                                        required
                                    >
                                        <option value="Utama">Utama</option>
                                        <option value="Alternatif">Alternatif</option>
                                        <option value="Varian">Varian</option>
                                    </select>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Satu barang pengadaan hanya boleh memiliki satu barang vendor Utama. Status
                                        Alternatif atau Varian boleh lebih dari satu.
                                    </p>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Nama Barang *</label>
                                <input
                                    type="text"
                                    value={data.nama_barang}
                                    onChange={(e) => setData('nama_barang', e.target.value)}
                                    className={inputClass}
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Satuan *</label>
                                    <input
                                        type="text"
                                        value={data.satuan}
                                        onChange={(e) => setData('satuan', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Stok *</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.stok}
                                        onChange={(e) => setData('stok', Number(e.target.value))}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Keterangan</label>
                                <textarea
                                    value={data.keterangan}
                                    onChange={(e) => setData('keterangan', e.target.value)}
                                    className={inputClass}
                                    rows={2}
                                />
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
