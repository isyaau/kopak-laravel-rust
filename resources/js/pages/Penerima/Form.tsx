import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface PenerimaForm {
    id?: number;
    nama: string;
    nip: string;
    unit_kerja: string;
    jabatan: string;
    telepon: string;
    email: string;
    aktif: boolean;
    created_at?: string;
    updated_at?: string;
}

interface Props {
    penerima: PenerimaForm;
}

export default function PenerimaForm({ penerima }: Props) {
    const { data, setData, post, put, processing } = useForm<PenerimaForm>({
        nama: penerima.nama ?? '',
        nip: penerima.nip ?? '',
        unit_kerja: penerima.unit_kerja ?? '',
        jabatan: penerima.jabatan ?? '',
        telepon: penerima.telepon ?? '',
        email: penerima.email ?? '',
        aktif: penerima.aktif ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (penerima.id) {
            put(`/penerima/${penerima.id}`);
        } else {
            post('/penerima');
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
                        {processing ? 'Menyimpan...' : penerima.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/penerima')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={penerima.id ? 'Edit Penerima' : 'Tambah Penerima'} />

                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {penerima.id ? 'Edit Penerima' : 'Tambah Penerima'}
                    </h1>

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
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">NIP</label>
                                    <input
                                        type="text"
                                        value={data.nip}
                                        onChange={(e) => setData('nip', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Unit Kerja *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.unit_kerja}
                                        onChange={(e) => setData('unit_kerja', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Jabatan</label>
                                <input
                                    type="text"
                                    value={data.jabatan}
                                    onChange={(e) => setData('jabatan', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Telepon</label>
                                    <input
                                        type="text"
                                        value={data.telepon}
                                        onChange={(e) => setData('telepon', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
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
