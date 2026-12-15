import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface KategoriForm {
    id?: number;
    kode_kategori: string;
    nama_kategori: string;
}

interface Props {
    kategori: KategoriForm;
}

export default function Form({ kategori }: Props) {
    const { data, setData, post, put, processing } = useForm<KategoriForm>({
        kode_kategori: kategori.kode_kategori ?? '',
        nama_kategori: kategori.nama_kategori ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (kategori.id) {
            put(`/kategori/${kategori.id}`);
        } else {
            post('/kategori');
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
                        {processing ? 'Menyimpan...' : kategori.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/kategori')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={kategori.id ? 'Edit Kategori' : 'Tambah Kategori'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {kategori.id ? 'Edit Kategori' : 'Tambah Kategori'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    Kode Kategori *
                                </label>
                                <input
                                    type="text"
                                    value={data.kode_kategori}
                                    onChange={(e) => setData('kode_kategori', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    Nama Kategori *
                                </label>
                                <input
                                    type="text"
                                    value={data.nama_kategori}
                                    onChange={(e) => setData('nama_kategori', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
