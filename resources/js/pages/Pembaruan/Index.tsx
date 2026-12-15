import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    Check,
    CheckCircle2,
    ClipboardCopy,
    CloudDownload,
    ExternalLink,
    GitBranch,
    RefreshCw,
    ShieldCheck,
    Sparkles,
    Terminal,
} from 'lucide-react';

import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface CommitInfo {
    sha: string;
    message: string;
    author: string;
    tanggal: string;
}

interface UpdateInfo {
    versi_sekarang: string;
    versi_terbaru: string | null;
    ada_pembaruan: boolean;
    sumber: string;
    nama_rilis: string | null;
    catatan_rilis: string | null;
    url_rilis: string | null;
    tanggal_rilis: string | null;
    repository: string;
    diperiksa_pada: string;
    error: string | null;
    commits: CommitInfo[];
}

interface Props {
    info: UpdateInfo;
}

const langkahUpdate = [
    {
        title: 'Cadangkan database',
        description: 'Buat backup database terlebih dahulu agar data pengadaan tetap aman.',
        command: null,
    },
    {
        title: 'Tarik kode terbaru',
        description: 'Buka folder aplikasi di terminal, lalu tarik perubahan dari GitHub.',
        command: 'git pull origin main',
    },
    {
        title: 'Perbarui backend',
        description: 'Bangun ulang aplikasi Rust setelah kode diperbarui.',
        command: 'cargo build --release',
    },
    {
        title: 'Perbarui tampilan',
        description: 'Pasang dependensi dan bangun ulang aset frontend.',
        command: 'npm ci && npm run build',
    },
    {
        title: 'Jalankan migrasi',
        description: 'Terapkan perubahan struktur database bila tersedia.',
        command: 'laravel migrate',
    },
    {
        title: 'Mulai ulang aplikasi',
        description: 'Hentikan server yang lama, lalu jalankan kembali layanan aplikasi.',
        command: 'laravel serve',
    },
];

function CommandRow({ label, command }: { label: string; command: string }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(command);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs">{command}</code>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={copy}
                title={`Salin perintah ${label}`}
                className="shrink-0"
            >
                {copied ? <Check className="text-success" /> : <ClipboardCopy />}
                {copied ? 'Tersalin' : 'Salin'}
            </Button>
        </div>
    );
}

export default function Index({ info }: Props) {
    const status = info.error ? 'error' : info.ada_pembaruan ? 'update' : info.versi_terbaru ? 'latest' : 'empty';
    const statusTone =
        status === 'update'
            ? 'border-warning/50 bg-warning/5'
            : status === 'latest'
              ? 'border-success/40 bg-success/5'
              : status === 'error'
                ? 'border-destructive/40 bg-destructive/5'
                : 'border-border bg-muted/30';

    return (
        <>
            <Head title="Pembaruan Aplikasi" />

            <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Pembaruan Aplikasi</h1>
                        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                            Periksa apakah sudah ada versi terbaru dari repositori GitHub, lihat catatan rilis, dan
                            ikuti panduan pembaruan yang aman.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.get('/pembaruan', {}, { preserveScroll: true, replace: true })}
                        >
                            <RefreshCw />
                            Periksa Ulang
                        </Button>
                        <Button size="sm" asChild>
                            <a href={info.repository} target="_blank" rel="noreferrer">
                                <ExternalLink />
                                Buka Repositori
                                <ArrowUpRight />
                            </a>
                        </Button>
                    </div>
                </div>

                <div className={`rounded-2xl border p-5 shadow-sm ${statusTone}`}>
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background shadow-sm">
                                {status === 'error' ? (
                                    <AlertTriangle className="size-5 text-destructive" />
                                ) : status === 'update' ? (
                                    <CloudDownload className="size-5 text-warning" />
                                ) : status === 'latest' ? (
                                    <CheckCircle2 className="size-5 text-success" />
                                ) : (
                                    <GitBranch className="size-5 text-muted-foreground" />
                                )}
                            </div>
                            <div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-lg font-semibold">
                                        {status === 'error'
                                            ? 'Pemeriksaan belum berhasil'
                                            : status === 'update'
                                              ? 'Pembaruan tersedia'
                                              : status === 'latest'
                                                ? 'Aplikasi sudah versi terbaru'
                                                : 'Belum ada rilis untuk dibandingkan'}
                                    </h2>
                                    <Badge
                                        variant={
                                            status === 'update'
                                                ? 'warning'
                                                : status === 'latest'
                                                  ? 'success'
                                                  : status === 'error'
                                                    ? 'destructive'
                                                    : 'secondary'
                                        }
                                    >
                                        {status === 'update'
                                            ? 'Update tersedia'
                                            : status === 'latest'
                                              ? 'Terbaru'
                                              : status === 'error'
                                                ? 'Gagal diperiksa'
                                                : 'Belum ada rilis'}
                                    </Badge>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {status === 'error'
                                        ? info.error
                                        : status === 'update'
                                          ? 'Versi baru sudah tersedia di GitHub. Ikuti panduan di bawah untuk memperbarui dengan aman.'
                                          : status === 'latest'
                                            ? 'Tidak ada versi baru yang perlu dipasang saat ini.'
                                            : 'Repositori belum memiliki rilis atau tag. Jika repositori bersifat privat, atur GITHUB_TOKEN pada server agar pembaruan dapat diperiksa.'}
                                </p>
                            </div>
                        </div>

                        <div className="grid shrink-0 grid-cols-2 gap-3 text-sm md:text-right">
                            <div>
                                <p className="text-xs uppercase tracking-wide text-muted-foreground">Terpasang</p>
                                <p className="font-semibold tabular-nums">v{info.versi_sekarang}</p>
                            </div>
                            <div>
                                <p className="text-xs uppercase tracking-wide text-muted-foreground">Terbaru</p>
                                <p className="font-semibold tabular-nums">{info.versi_terbaru ?? 'Belum ada rilis'}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                            <ShieldCheck className="size-3.5" /> Versi Terpasang
                        </div>
                        <div className="mt-1 text-xl font-semibold tabular-nums">v{info.versi_sekarang}</div>
                    </div>
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                            <Sparkles className="size-3.5" /> Versi Terbaru
                        </div>
                        <div className="mt-1 text-xl font-semibold tabular-nums">{info.versi_terbaru ?? '-'}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">{info.sumber}</div>
                    </div>
                    <div className="rounded-xl border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                            <RefreshCw className="size-3.5" /> Terakhir Diperiksa
                        </div>
                        <div className="mt-1 text-sm font-medium">{info.diperiksa_pada}</div>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Sparkles className="size-4 text-primary" />
                                Apa yang Baru
                            </CardTitle>
                            <CardDescription>
                                {info.nama_rilis
                                    ? `${info.nama_rilis}${info.tanggal_rilis ? ` · ${formatDate(info.tanggal_rilis)}` : ''}`
                                    : 'Catatan rilis dan aktivitas terbaru dari repositori.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {info.catatan_rilis ? (
                                <div className="max-h-72 overflow-y-auto whitespace-pre-line rounded-lg border bg-muted/30 p-3 text-sm leading-relaxed">
                                    {info.catatan_rilis}
                                </div>
                            ) : (
                                <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                    Belum ada catatan rilis. Ringkasan perubahan terbaru dapat dilihat pada daftar
                                    aktivitas di bawah.
                                </p>
                            )}

                            {info.url_rilis && (
                                <Button variant="outline" size="sm" asChild>
                                    <a href={info.url_rilis} target="_blank" rel="noreferrer">
                                        <GitBranch />
                                        Lihat rilis di GitHub
                                        <ArrowUpRight />
                                    </a>
                                </Button>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Terminal className="size-4 text-primary" />
                                Panduan Update
                            </CardTitle>
                            <CardDescription>
                                Jalankan langkah berikut di folder aplikasi pada server. Salin perintah dengan tombol
                                yang tersedia.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3 text-xs leading-relaxed text-muted-foreground">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                                <span>
                                    Selalu cadangkan database sebelum memperbarui. Lakukan pembaruan di luar jam
                                    operasional agar pengguna tidak terganggu.
                                </span>
                            </div>

                            <ol className="space-y-3">
                                {langkahUpdate.map((langkah, index) => (
                                    <li key={langkah.title} className="flex gap-3">
                                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                            {index + 1}
                                        </span>
                                        <div className="min-w-0 flex-1 space-y-1.5">
                                            <p className="text-sm font-medium">{langkah.title}</p>
                                            <p className="text-xs text-muted-foreground">{langkah.description}</p>
                                            {langkah.command && (
                                                <CommandRow label={langkah.title} command={langkah.command} />
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="flex-row items-center justify-between space-y-0">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <GitBranch className="size-4 text-primary" />
                                Aktivitas Repositori
                            </CardTitle>
                            <CardDescription>Perubahan terbaru yang tersedia di GitHub.</CardDescription>
                        </div>
                        <Badge variant="secondary">{info.repository.replace('https://github.com/', '')}</Badge>
                    </CardHeader>
                    <CardContent>
                        {info.commits.length === 0 ? (
                            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                Belum ada aktivitas yang dapat ditampilkan.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border rounded-lg border">
                                {info.commits.map((commit) => (
                                    <li
                                        key={commit.sha}
                                        className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-sm"
                                    >
                                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                                            {commit.sha}
                                        </code>
                                        <span className="min-w-0 flex-1 truncate">{commit.message}</span>
                                        <span className="text-xs text-muted-foreground">{commit.author}</span>
                                        {commit.tanggal && (
                                            <span className="text-xs text-muted-foreground">
                                                {formatDate(commit.tanggal)}
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
