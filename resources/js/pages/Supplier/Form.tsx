import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface SupplierForm {
    id?: number;
    nama_supplier: string;
    nama_perusahaan: string;
    alamat: string;
    telepon: string;
}

interface Props {
    supplier: SupplierForm;
}

export default function Form({ supplier }: Props) {
    const { data, setData, post, put, processing } = useForm<SupplierForm>({
        nama_supplier: supplier.nama_supplier ?? '',
        nama_perusahaan: supplier.nama_perusahaan ?? '',
        alamat: supplier.alamat ?? '',
        telepon: supplier.telepon ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (supplier.id) {
            put(`/supplier/${supplier.id}`);
        } else {
            post('/supplier');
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
                        {processing ? 'Menyimpan...' : supplier.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/supplier')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={supplier.id ? 'Edit Supplier' : 'Tambah Supplier'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {supplier.id ? 'Edit Supplier' : 'Tambah Supplier'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    Nama Supplier *
                                </label>
                                <input
                                    type="text"
                                    value={data.nama_supplier}
                                    onChange={(e) => setData('nama_supplier', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">
                                    Nama Perusahaan *
                                </label>
                                <input
                                    type="text"
                                    value={data.nama_perusahaan}
                                    onChange={(e) => setData('nama_perusahaan', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Alamat *</label>
                                <textarea
                                    value={data.alamat}
                                    onChange={(e) => setData('alamat', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    rows={2}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Telepon *</label>
                                <input
                                    type="text"
                                    value={data.telepon}
                                    onChange={(e) => setData('telepon', e.target.value)}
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
