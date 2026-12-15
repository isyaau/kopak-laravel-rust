import React, { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';

export default function Login() {
    const { props } = usePage();
    const appVersion = typeof props.appVersion === 'string' ? props.appVersion : '0.1.0';
    const year = typeof props.year === 'number' ? props.year : new Date().getFullYear();
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });
    const [showPassword, setShowPassword] = useState(false);

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        post('/login', { onFinish: () => reset('password') });
    };

    return (
        <div className="grid min-h-screen bg-background lg:grid-cols-2">
            <div className="relative flex items-center justify-center overflow-hidden px-4 py-10 sm:px-8">
                <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-primary/20 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-32 -right-32 size-96 rounded-full bg-primary/10 blur-3xl" />

                <div className="relative w-full max-w-md">
                    <div className="mb-6 flex flex-col items-center gap-3 text-center">
                        <img
                            src="/images/kopinka-logo-square.png"
                            alt="Logo KOPINKA"
                            className="size-14 rounded-xl object-cover shadow-lg"
                        />
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight">Koperasi Kopinka</h1>
                            <p className="text-sm text-muted-foreground">Sistem Pengadaan ATK</p>
                        </div>
                    </div>

                    <div className="rounded-2xl border bg-card p-6 shadow-xl">
                        <Head title="Masuk" />
                        <h2 className="text-lg font-semibold tracking-tight">Masuk ke akun Anda</h2>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Gunakan email dan kata sandi untuk melanjutkan.
                        </p>

                        <form onSubmit={submit} className="mt-6 space-y-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-foreground">Email</label>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(event) => setData('email', event.target.value)}
                                        className="w-full rounded-md border py-2 pl-9 pr-3"
                                        placeholder="nama@kopin.id"
                                        autoComplete="username"
                                        autoFocus
                                        required
                                    />
                                </div>
                                {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-foreground">Kata Sandi</label>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(event) => setData('password', event.target.value)}
                                        className="w-full rounded-md border py-2 pl-9 pr-10"
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((value) => !value)}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
                                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                    >
                                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                    </button>
                                </div>
                                {errors.password && <p className="mt-1 text-xs text-destructive">{errors.password}</p>}
                            </div>

                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="size-4 rounded border-input accent-primary"
                                />
                                Ingat saya
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
                            >
                                {processing ? 'Memproses...' : 'Masuk'}
                            </button>
                        </form>
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <ShieldCheck className="size-3.5 text-primary" />
                        Akses aman &amp; terverifikasi
                    </div>

                    <p className="mt-3 text-center text-xs text-muted-foreground">
                        Akun demo: <span className="font-medium text-foreground">admin@kopin.id</span> /{' '}
                        <span className="font-medium text-foreground">admin123</span>
                    </p>

                    <div className="mt-6 flex flex-col items-center gap-1 text-center text-[11px] text-muted-foreground">
                        <p>© {year} Koperasi Jasa Pegawai Industri Kereta Api. Seluruh hak cipta dilindungi.</p>
                        <p className="inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 font-medium text-foreground">
                            Versi {appVersion}
                        </p>
                    </div>
                </div>
            </div>

            <div className="relative hidden lg:block">
                <img
                    src="/images/login-hero.jpg"
                    alt="Ruang rapat perkantoran koperasi"
                    className="absolute inset-0 size-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-br from-primary/85 via-primary/50 to-slate-950/75" />

                <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-14">
                    <div className="flex items-center gap-3">
                        <img
                            src="/images/kopinka-logo-square.png"
                            alt="Logo KOPINKA"
                            className="size-11 rounded-lg object-cover shadow-lg ring-1 ring-white/30"
                        />
                        <div>
                            <p className="text-sm font-semibold tracking-tight">Koperasi Kopinka</p>
                            <p className="text-xs text-white/80">Sistem Pengadaan ATK</p>
                        </div>
                    </div>

                    <div className="max-w-lg space-y-6">
                        <h2 className="text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
                            Pengadaan ATK yang rapi, cepat, dan terukur.
                        </h2>
                        <p className="text-sm leading-relaxed text-white/85">
                            Satu panel untuk mengelola permintaan, pembelian, pengiriman, tagihan, hingga laporan
                            pengadaan koperasi.
                        </p>
                        <ul className="space-y-3 text-sm text-white/90">
                            {[
                                'Permintaan dan persetujuan terpusat',
                                'PO, pengiriman, dan tagihan saling terhubung',
                                'Rekap pemenuhan dan laporan siap cetak',
                            ].map((item) => (
                                <li key={item} className="flex items-center gap-2.5">
                                    <CheckCircle2 className="size-4 shrink-0 text-white" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="flex items-center justify-between text-xs text-white/70">
                        <span>Sistem internal koperasi</span>
                        <span>Foto: Unsplash</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
