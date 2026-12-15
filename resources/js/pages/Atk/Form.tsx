import { FormModal } from '@/components/layout/form-modal';
import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { router } from '@inertiajs/react';

interface AtkForm {
    nama: string;
    kode: string;
    kategori: string;
    satuan: string;
    harga_satuan: number;
    stok_awal: number;
    stok_akhir: number;
    stok_minimal: number;
    satuan_pembelian: string;
    konversi: number;
    keterangan: string;
    aktif: boolean;
    created_at?: string;
    updated_at?: string;
}

interface Props {
    atk: AtkForm & { id?: number };
}

export default function AtkForm({ atk }: Props) {
    const [errors, setErrors] = useState<Record<string, string>>({});

    const { data, setData, post, put, processing } = useForm<AtkForm>({
        nama: atk.nama ?? '',
        kode: atk.kode ?? '',
        kategori: atk.kategori ?? 'Kertas',
        satuan: atk.satuan ?? '',
        harga_satuan: atk.harga_satuan ?? 0,
        stok_awal: atk.stok_awal ?? 0,
        stok_akhir: atk.stok_akhir ?? 0,
        stok_minimal: atk.stok_minimal ?? 0,
        satuan_pembelian: atk.satuan_pembelian ?? '',
        konversi: atk.konversi ?? 1,
        keterangan: atk.keterangan ?? '',
        aktif: atk.aktif ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});

        if (atk.id) {
            put(`/atk/${atk.id}`);
        } else {
            post('/atk');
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
                        {processing ? 'Menyimpan...' : atk.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/atk')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={atk.id ? 'Edit ATK' : 'Tambah ATK'} />

                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">{atk.id ? 'Edit ATK' : 'Tambah ATK'}</h1>

                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Nama *</label>
                                <input
                                    type="text"
                                    value={data.nama}
                                    onChange={(e) => setData('nama', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                                {errors.nama && <p className="text-red-500 text-sm mt-1">{errors.nama}</p>}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Kode *</label>
                                    <input
                                        type="text"
                                        value={data.kode}
                                        onChange={(e) => setData('kode', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.kode && <p className="text-red-500 text-sm mt-1">{errors.kode}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Kategori *</label>
                                    <select
                                        value={data.kategori}
                                        onChange={(e) => setData('kategori', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    >
                                        <option value="Kertas">Kertas</option>
                                        <option value="Alat Tulis">Alat Tulis</option>
                                        <option value="Lemari">Lemari</option>
                                    </select>
                                    {errors.kategori && <p className="text-red-500 text-sm mt-1">{errors.kategori}</p>}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Satuan *</label>
                                    <input
                                        type="text"
                                        value={data.satuan}
                                        onChange={(e) => setData('satuan', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.satuan && <p className="text-red-500 text-sm mt-1">{errors.satuan}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Harga Satuan *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.harga_satuan}
                                        onChange={(e) => setData('harga_satuan', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.harga_satuan && (
                                        <p className="text-red-500 text-sm mt-1">{errors.harga_satuan}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Stok Awal *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.stok_awal}
                                        onChange={(e) => setData('stok_awal', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.stok_awal && (
                                        <p className="text-red-500 text-sm mt-1">{errors.stok_awal}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Stok Akhir *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.stok_akhir}
                                        onChange={(e) => setData('stok_akhir', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.stok_akhir && (
                                        <p className="text-red-500 text-sm mt-1">{errors.stok_akhir}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Stok Minimal *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.stok_minimal}
                                        onChange={(e) => setData('stok_minimal', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.stok_minimal && (
                                        <p className="text-red-500 text-sm mt-1">{errors.stok_minimal}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Satuan Pembelian
                                    </label>
                                    <input
                                        type="text"
                                        value={data.satuan_pembelian}
                                        onChange={(e) => setData('satuan_pembelian', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                    {errors.satuan_pembelian && (
                                        <p className="text-red-500 text-sm mt-1">{errors.satuan_pembelian}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Konversi *</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.konversi}
                                        onChange={(e) => setData('konversi', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                    {errors.konversi && <p className="text-red-500 text-sm mt-1">{errors.konversi}</p>}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Keterangan</label>
                                <textarea
                                    value={data.keterangan}
                                    onChange={(e) => setData('keterangan', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    rows={3}
                                />
                                {errors.keterangan && <p className="text-red-500 text-sm mt-1">{errors.keterangan}</p>}
                            </div>

                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={data.aktif}
                                    onChange={(e) => setData('aktif', e.target.checked)}
                                    className="w-4 h-4"
                                />
                                <label className="text-sm text-foreground">Aktif</label>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
