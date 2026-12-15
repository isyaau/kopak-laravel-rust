import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';

interface UserForm {
    id?: number;
    username: string;
    password: string;
    nama: string;
    role: string;
}

interface Props {
    user: UserForm;
}

export default function Form({ user }: Props) {
    const { data, setData, post, put, processing } = useForm<UserForm>({
        username: user.username ?? '',
        password: user.password ?? '',
        nama: user.nama ?? '',
        role: user.role ?? 'admin',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user.id) {
            put(`/user/${user.id}`);
        } else {
            post('/user');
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
                        {processing ? 'Menyimpan...' : user.id ? 'Update' : 'Simpan'}
                    </button>
                    <button
                        type="button"
                        onClick={() => router.get('/user')}
                        className="px-4 py-2 bg-secondary text-foreground rounded-md hover:bg-secondary/80"
                    >
                        Batal
                    </button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={user.id ? 'Edit User' : 'Tambah User'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {user.id ? 'Edit User' : 'Tambah User'}
                    </h1>
                    <div className="rounded-xl border bg-card shadow-sm p-6">
                        <form id="form-modal-form" onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Username *</label>
                                <input
                                    type="text"
                                    value={data.username}
                                    onChange={(e) => setData('username', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Password *</label>
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                    required
                                    minLength={6}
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
                            <div>
                                <label className="block text-sm font-medium text-foreground mb-1">Role *</label>
                                <select
                                    value={data.role}
                                    onChange={(e) => setData('role', e.target.value)}
                                    className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-ring"
                                >
                                    <option value="admin">Admin</option>
                                    <option value="staff">Staff</option>
                                    <option value="finance">Finance</option>
                                </select>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </FormModal>
    );
}
