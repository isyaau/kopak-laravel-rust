import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface DivisiForm {
    id?: number;
    nama_divisi: string;
    instansi?: string | null;
}

interface Props {
    divisi: DivisiForm;
}

export default function Form({ divisi }: Props) {
    const { data, setData, post, put, processing } = useForm<DivisiForm>({
        nama_divisi: divisi.nama_divisi ?? '',
        instansi: divisi.instansi ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (divisi.id) {
            put(`/divisi/${divisi.id}`);
        } else {
            post('/divisi');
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
                        {processing ? 'Menyimpan...' : divisi.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/divisi')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={divisi.id ? 'Edit Divisi' : 'Tambah Divisi'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {divisi.id ? 'Edit Divisi' : 'Tambah Divisi'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Nama Divisi *</label>
                                <input
                                    type="text"
                                    value={data.nama_divisi}
                                    onChange={(e) => setData('nama_divisi', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Instansi</label>
                                <input
                                    type="text"
                                    value={data.instansi ?? ''}
                                    onChange={(e) => setData('instansi', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    placeholder="PT INKA"
                                />
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
