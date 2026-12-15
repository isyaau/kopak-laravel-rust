import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface SpkForm {
    id?: number;
    no_spk: string;
    tanggal_spk: string;
    nama: string;
}

interface Props {
    spk: SpkForm;
}

export default function Form({ spk }: Props) {
    const { data, setData, post, put, processing } = useForm<SpkForm>({
        no_spk: spk.no_spk ?? '',
        tanggal_spk: spk.tanggal_spk ?? '',
        nama: spk.nama ?? '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (spk.id) {
            put(`/spk/${spk.id}`);
        } else {
            post('/spk');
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
                        {processing ? 'Menyimpan...' : spk.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/spk')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={spk.id ? 'Edit SPK' : 'Tambah SPK'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">{spk.id ? 'Edit SPK' : 'Tambah SPK'}</h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">No. SPK *</label>
                                <input
                                    type="text"
                                    value={data.no_spk}
                                    onChange={(e) => setData('no_spk', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Tanggal *</label>
                                <input
                                    type="date"
                                    value={data.tanggal_spk}
                                    onChange={(e) => setData('tanggal_spk', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Nama *</label>
                                <input
                                    type="text"
                                    value={data.nama}
                                    onChange={(e) => setData('nama', e.target.value)}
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
