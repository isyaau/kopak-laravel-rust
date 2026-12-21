import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface BarangPengadaanForm {
    id?: number;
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
    barang_pengadaan: BarangPengadaanForm;
    kategori: Kategori[];
    spk: Spk[];
}

export default function Form({ barang_pengadaan, kategori, spk }: Props) {
    const { data, setData, post, put, processing } = useForm<BarangPengadaanForm>({
        kode_barang: barang_pengadaan.kode_barang ?? '',
        id_kategori: barang_pengadaan.id_kategori ?? 0,
        id_spk: barang_pengadaan.id_spk ?? null,
        jenis_barang: barang_pengadaan.jenis_barang ?? '',
        nama_barang: barang_pengadaan.nama_barang ?? '',
        satuan: barang_pengadaan.satuan ?? '',
        harga_kontrak: barang_pengadaan.harga_kontrak ?? 0,
        harga_max_pengadaan: barang_pengadaan.harga_max_pengadaan ?? 0,
    });

    const hitungHargaMax = (hargaKontrak: number) => Math.floor((Number(hargaKontrak || 0) * 100) / 112);

    const ubahHargaKontrak = (value: number) => {
        setData((current) => ({
            ...current,
            harga_kontrak: value,
            harga_max_pengadaan: hitungHargaMax(value),
        }));
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (barang_pengadaan.id) {
            put(`/barang-pengadaan/${barang_pengadaan.id}`);
        } else {
            post('/barang-pengadaan');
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
                        {processing ? 'Menyimpan...' : barang_pengadaan.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/barang-pengadaan')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={barang_pengadaan.id ? 'Edit Barang Pengadaan' : 'Tambah Barang Pengadaan'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {barang_pengadaan.id ? 'Edit Barang Pengadaan' : 'Tambah Barang Pengadaan'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Kode Barang *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.kode_barang}
                                        onChange={(e) => setData('kode_barang', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Kategori *</label>
                                    <select
                                        value={data.id_kategori || ''}
                                        onChange={(e) => setData('id_kategori', Number(e.target.value))}
                                        className={inputClass}
                                        required
                                    >
                                        <option value="">Pilih kategori</option>
                                        {kategori.map((item) => (
                                            <option key={item.id} value={item.id}>
                                                {item.nama_kategori}
                                            </option>
                                        ))}
                                    </select>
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
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Jenis Barang *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.jenis_barang}
                                        onChange={(e) => setData('jenis_barang', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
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
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Harga Kontrak *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.harga_kontrak}
                                        onChange={(e) => ubahHargaKontrak(Number(e.target.value))}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Harga Max Pengadaan (otomatis)
                                    </label>
                                    <input
                                        type="number"
                                        value={data.harga_max_pengadaan}
                                        readOnly
                                        className={`${inputClass} bg-muted text-muted-foreground`}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Dihitung otomatis: Harga Kontrak × 100 / 112.
                                    </p>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">SPK</label>
                                <select
                                    value={data.id_spk ?? ''}
                                    onChange={(e) => setData('id_spk', e.target.value ? Number(e.target.value) : null)}
                                    className={inputClass}
                                >
                                    <option value="">Tanpa SPK</option>
                                    {spk.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.no_spk}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
