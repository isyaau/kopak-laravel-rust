import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface SupplierForm {
    id?: number;
    nama: string;
    nip: string;
    alamat: string;
    telepon: string;
    email: string;
    kontak: string;
    no_rekening: string;
    bank: string;
    npwp: string;
    limit_kredit: number;
    saldo_kredit: number;
    aktif: boolean;
    created_at?: string;
    updated_at?: string;
}

interface Props {
    supplier: SupplierForm;
}

export default function SupplierForm({ supplier }: Props) {
    const { data, setData, post, put, processing } = useForm<SupplierForm>({
        nama: supplier.nama ?? '',
        nip: supplier.nip ?? '',
        alamat: supplier.alamat ?? '',
        telepon: supplier.telepon ?? '',
        email: supplier.email ?? '',
        kontak: supplier.kontak ?? '',
        no_rekening: supplier.no_rekening ?? '',
        bank: supplier.bank ?? '',
        npwp: supplier.npwp ?? '',
        limit_kredit: supplier.limit_kredit ?? 0,
        saldo_kredit: supplier.saldo_kredit ?? 0,
        aktif: supplier.aktif ?? true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (supplier.id) {
            put(`/suppliers/${supplier.id}`);
        } else {
            post('/suppliers');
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
                        onClick={() => router.get('/suppliers')}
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
                                    <label className="block text-sm font-medium text-foreground mb-1">NIP *</label>
                                    <input
                                        type="text"
                                        value={data.nip}
                                        onChange={(e) => setData('nip', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Telepon</label>
                                    <input
                                        type="text"
                                        value={data.telepon}
                                        onChange={(e) => setData('telepon', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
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

                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Alamat</label>
                                <textarea
                                    value={data.alamat}
                                    onChange={(e) => setData('alamat', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    rows={2}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        No. Rekening
                                    </label>
                                    <input
                                        type="text"
                                        value={data.no_rekening}
                                        onChange={(e) => setData('no_rekening', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Bank</label>
                                    <input
                                        type="text"
                                        value={data.bank}
                                        onChange={(e) => setData('bank', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">NPWP</label>
                                    <input
                                        type="text"
                                        value={data.npwp}
                                        onChange={(e) => setData('npwp', e.target.value)}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Limit Kredit
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.limit_kredit}
                                        onChange={(e) => setData('limit_kredit', Number(e.target.value))}
                                        className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Saldo Kredit
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.saldo_kredit}
                                        onChange={(e) => setData('saldo_kredit', Number(e.target.value))}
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
