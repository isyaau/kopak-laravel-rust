import { useEffect } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { KeyRound, Save, ShieldCheck, UserRound } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface User {
    id: number;
    name: string;
    email: string;
}

interface Props {
    user: User;
}

const inputClass =
    'w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

function initials(name: string) {
    return (
        name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join('') || 'AD'
    );
}

export default function Edit({ user }: Props) {
    const { props } = usePage();
    const appName = typeof props.name === 'string' ? props.name : 'Koperasi Kopinka';

    const profileForm = useForm({
        name: user.name,
        email: user.email,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        profileForm.setData({ name: user.name, email: user.email });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user.name, user.email]);

    const submitProfile = (event: React.FormEvent) => {
        event.preventDefault();
        profileForm.put('/profile', { preserveScroll: true });
    };

    const submitPassword = (event: React.FormEvent) => {
        event.preventDefault();
        passwordForm.put('/profile/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <>
            <Head title="Profil Saya" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Profil Saya</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Kelola informasi akun dan kata sandi Anda sendiri.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader className="flex-row items-center gap-3 space-y-0">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                                {initials(user.name)}
                            </div>
                            <div className="min-w-0">
                                <CardTitle className="truncate text-base">{user.name}</CardTitle>
                                <CardDescription className="truncate">{user.email}</CardDescription>
                            </div>
                            <Badge variant="secondary" className="ml-auto shrink-0">
                                <ShieldCheck /> Terverifikasi
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitProfile} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label htmlFor="name" className="block text-sm font-medium">
                                        Nama Lengkap
                                    </label>
                                    <input
                                        id="name"
                                        type="text"
                                        value={profileForm.data.name}
                                        onChange={(event) => profileForm.setData('name', event.target.value)}
                                        className={inputClass}
                                        placeholder="Nama lengkap"
                                        autoComplete="name"
                                        required
                                    />
                                    {profileForm.errors.name && (
                                        <p className="text-xs text-destructive">{profileForm.errors.name}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="email" className="block text-sm font-medium">
                                        Email
                                    </label>
                                    <input
                                        id="email"
                                        type="email"
                                        value={profileForm.data.email}
                                        onChange={(event) => profileForm.setData('email', event.target.value)}
                                        className={inputClass}
                                        placeholder="nama@kopin.id"
                                        autoComplete="email"
                                        required
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Email ini dipakai untuk masuk ke aplikasi {appName}.
                                    </p>
                                    {profileForm.errors.email && (
                                        <p className="text-xs text-destructive">{profileForm.errors.email}</p>
                                    )}
                                </div>

                                <Button type="submit" disabled={profileForm.processing} className="w-full sm:w-auto">
                                    <Save />
                                    {profileForm.processing ? 'Menyimpan...' : 'Simpan Profil'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex-row items-center gap-3 space-y-0">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <KeyRound className="size-4" />
                            </div>
                            <div>
                                <CardTitle className="text-base">Ubah Kata Sandi</CardTitle>
                                <CardDescription>Gunakan kata sandi yang kuat dan mudah Anda ingat.</CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitPassword} className="space-y-4">
                                <div className="space-y-1.5">
                                    <label htmlFor="current_password" className="block text-sm font-medium">
                                        Kata Sandi Saat Ini
                                    </label>
                                    <input
                                        id="current_password"
                                        type="password"
                                        value={passwordForm.data.current_password}
                                        onChange={(event) =>
                                            passwordForm.setData('current_password', event.target.value)
                                        }
                                        className={inputClass}
                                        autoComplete="current-password"
                                        required
                                    />
                                    {passwordForm.errors.current_password && (
                                        <p className="text-xs text-destructive">
                                            {passwordForm.errors.current_password}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="password" className="block text-sm font-medium">
                                        Kata Sandi Baru
                                    </label>
                                    <input
                                        id="password"
                                        type="password"
                                        value={passwordForm.data.password}
                                        onChange={(event) => passwordForm.setData('password', event.target.value)}
                                        className={inputClass}
                                        autoComplete="new-password"
                                        required
                                    />
                                    {passwordForm.errors.password && (
                                        <p className="text-xs text-destructive">{passwordForm.errors.password}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="password_confirmation" className="block text-sm font-medium">
                                        Konfirmasi Kata Sandi Baru
                                    </label>
                                    <input
                                        id="password_confirmation"
                                        type="password"
                                        value={passwordForm.data.password_confirmation}
                                        onChange={(event) =>
                                            passwordForm.setData('password_confirmation', event.target.value)
                                        }
                                        className={inputClass}
                                        autoComplete="new-password"
                                        required
                                    />
                                </div>

                                <p className="text-xs text-muted-foreground">
                                    Mengubah kata sandi akan mengeluarkan Anda dari sesi lain yang masih aktif.
                                </p>

                                <Button type="submit" disabled={passwordForm.processing} className="w-full sm:w-auto">
                                    <KeyRound />
                                    {passwordForm.processing ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <UserRound className="size-4" />
                        Ingin mengelola pengaturan aplikasi?
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/settings">Buka Pengaturan Aplikasi</Link>
                    </Button>
                </div>
            </div>
        </>
    );
}
