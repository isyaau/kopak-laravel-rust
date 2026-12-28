import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    Check,
    CheckCircle2,
    ClipboardCopy,
    CloudDownload,
    Database,
    Download,
    ExternalLink,
    GitBranch,
    Loader2,
    Play,
    RefreshCw,
    RotateCcw,
    ShieldCheck,
    Sparkles,
    Terminal,
    Trash2,
    Upload,
    WifiOff,
} from 'lucide-react';

import { formatDate, formatTime } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';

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
    installer_tersedia: boolean | null;
    installer_nama: string | null;
    commits: CommitInfo[];
}

interface Props {
    info: UpdateInfo;
    status: UpdateStatus;
    bisa_update: boolean;
    terpasang: boolean;
    bisa_rollback: boolean;
    backups: BackupInfo[];
}

interface BackupInfo {
    nama: string;
    ukuran: number;
    ukuran_label: string;
    dibuat: string;
    keterangan: string;
}

interface UpdateStatus {
    state: string;
    step: string;
    progress: number;
    mode: string;
    log: string[];
    started_at: string | null;
    finished_at: string | null;
    error: string | null;
    rollback: string | null;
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

const langkahInstaller = [
    {
        title: 'Cadangkan database',
        description: 'Cadangan database dibuat otomatis sebelum installer dijalankan.',
        command: null,
    },
    {
        title: 'Unduh installer resmi',
        description: 'Installer versi terbaru diambil langsung dari rilis GitHub.',
        command: null,
    },
    {
        title: 'Pasang pembaruan',
        description: 'Installer berjalan tanpa dialog dan mempertahankan database, .env, dan cadangan.',
        command: null,
    },
    {
        title: 'Layanan menyala kembali',
        description: 'Layanan KOPINKA dan PostgreSQL dijalankan ulang, lalu aplikasi siap dipakai.',
        command: null,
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

export default function Index({ info, status: statusAwal, bisa_update, terpasang, bisa_rollback, backups }: Props) {
    const [proses, setProses] = useState<UpdateStatus>(statusAwal);
    const [terputus, setTerputus] = useState(false);
    const [membuatCadangan, setMembuatCadangan] = useState(false);
    const [berkasUnggahan, setBerkasUnggahan] = useState<File | null>(null);
    const [mengunggah, setMengunggah] = useState(false);
    const [konfirmasi, setKonfirmasi] = useState<{ aksi: 'pulihkan' | 'hapus' | 'unggah'; nama: string } | null>(null);
    const [konfirmasiRollback, setKonfirmasiRollback] = useState(false);
    const sedangBerjalan = proses.state === 'running';
    const modePemulihan = proses.mode === 'restore' || (!proses.mode && proses.step.toLowerCase().includes('pemulih'));
    const modeRollback = proses.mode === 'rollback' || Boolean(proses.rollback);
    const sedangRollback = sedangBerjalan && modeRollback;
    const rollbackText = proses.rollback?.toLowerCase() ?? '';
    const rollbackBerhasil = rollbackText.includes('berhasil') && !rollbackText.includes('gagal');
    const persenProses = Math.min(100, Math.max(0, proses.progress));

    useEffect(() => {
        setProses(statusAwal);
    }, [statusAwal]);

    useEffect(() => {
        if (statusAwal.state === 'running') bukaHalamanProses();
    }, [statusAwal.state]);

    useEffect(() => {
        if (!sedangBerjalan) return;

        let aktif = true;

        const periksaStatus = async () => {
            try {
                const response = await fetch('/pembaruan/status', {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                });

                if (!response.ok) throw new Error('status tidak tersedia');

                const data = (await response.json()) as UpdateStatus;

                if (!aktif) return;

                setProses(data);
                setTerputus(false);
            } catch {
                if (aktif) setTerputus(true);
            }
        };

        void periksaStatus();
        const timer = window.setInterval(() => void periksaStatus(), 1000);

        return () => {
            aktif = false;
            window.clearInterval(timer);
        };
    }, [sedangBerjalan]);

    // Pembaruan/rollback/pemulihan memakai halaman progres statis di public/
    // agar dialog tetap hidup saat layanan KOPINKA dihentikan sementara.
    const bukaHalamanProses = () => {
        window.location.assign('/pembaruan-proses.html');
    };

    const mulaiUpdate = () => {
        setTerputus(false);
        setProses((sebelumnya) => ({
            ...sebelumnya,
            state: 'running',
            step: 'Menyiapkan pembaruan',
            progress: 2,
            mode: terpasang ? 'update' : 'update-dev',
            log: ['Pembaruan dimulai oleh administrator.'],
            error: null,
            rollback: null,
        }));
        router.post('/pembaruan/jalankan', {}, { preserveScroll: true });
    };

    const mulaiRollback = () => {
        setKonfirmasiRollback(false);
        setTerputus(false);
        setProses((sebelumnya) => ({
            ...sebelumnya,
            state: 'running',
            step: 'Menyiapkan rollback',
            progress: 2,
            mode: 'rollback',
            error: null,
            rollback: 'Rollback sedang berjalan...',
        }));
        router.post('/pembaruan/rollback', {}, { preserveScroll: true });
    };

    const buatCadangan = () => {
        setMembuatCadangan(true);
        router.post(
            '/pembaruan/backup',
            {},
            {
                preserveScroll: true,
                onFinish: () => setMembuatCadangan(false),
            },
        );
    };

    const jalankanKonfirmasi = () => {
        if (!konfirmasi) return;

        const { aksi, nama } = konfirmasi;
        const url = `/pembaruan/backup/${encodeURIComponent(nama)}`;

        setKonfirmasi(null);

        if (aksi === 'pulihkan') {
            setTerputus(false);
            router.post(`${url}/pulihkan`, {}, { preserveScroll: true });
        } else if (aksi === 'unggah') {
            if (!berkasUnggahan) return;

            const data = new FormData();
            data.append('backup', berkasUnggahan);

            setTerputus(false);
            setMengunggah(true);
            router.post('/pembaruan/backup/unggah', data, {
                preserveScroll: true,
                onFinish: () => {
                    setMengunggah(false);
                    setBerkasUnggahan(null);
                },
            });
        } else {
            router.delete(url, { preserveScroll: true });
        }
    };

    const status = info.error ? 'error' : info.ada_pembaruan ? 'update' : info.versi_terbaru ? 'latest' : 'empty';
    const installerTersedia = info.installer_tersedia !== false;
    const langkahAktif = terpasang ? langkahInstaller : langkahUpdate;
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
                            {terpasang
                                ? 'Periksa rilis terbaru, lalu unduh dan pasang pembaruan otomatis. Server akan berhenti sebentar saat installer berjalan. Jika pembaruan gagal, versi sebelumnya dipulihkan otomatis.'
                                : 'Periksa versi terbaru dari repositori GitHub, lalu perbarui aplikasi dengan satu klik. Catatan rilis dan panduan manual tetap tersedia sebagai cadangan.'}
                        </p>
                        {terpasang && (
                            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                                Installer resmi diunduh dari GitHub Releases dan dijalankan otomatis. Cadangan database
                                dibuat terlebih dahulu sebelum pemasangan.
                            </p>
                        )}
                        {terpasang && info.ada_pembaruan && !installerTersedia && (
                            <p className="mt-2 flex max-w-2xl items-start gap-1.5 text-xs leading-relaxed text-warning">
                                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                Rilis {info.versi_terbaru ?? 'terbaru'} belum menyertakan installer KOPINKA-Setup.
                                Unggah installer ke aset rilis GitHub agar pembaruan satu klik dapat dijalankan.
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {bisa_update && (
                            <Button
                                size="sm"
                                onClick={mulaiUpdate}
                                disabled={sedangBerjalan || (terpasang && !installerTersedia)}
                            >
                                {sedangBerjalan ? <Loader2 className="animate-spin" /> : <Play />}
                                {sedangBerjalan
                                    ? 'Sedang Memperbarui...'
                                    : terpasang
                                      ? 'Unduh & Pasang Update'
                                      : 'Update Sekarang'}
                            </Button>
                        )}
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

                {proses.state !== 'idle' && (
                    <div
                        className={`rounded-2xl border p-5 shadow-sm ${
                            proses.state === 'success'
                                ? 'border-success/40 bg-success/5'
                                : proses.state === 'failed'
                                  ? 'border-destructive/40 bg-destructive/5'
                                  : 'border-primary/40 bg-primary/5'
                        }`}
                    >
                        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background shadow-sm">
                                    {proses.state === 'running' ? (
                                        <Loader2 className="size-5 animate-spin text-primary" />
                                    ) : proses.state === 'success' ? (
                                        <CheckCircle2 className="size-5 text-success" />
                                    ) : (
                                        <AlertTriangle className="size-5 text-destructive" />
                                    )}
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-base font-semibold">
                                            {proses.state === 'running'
                                                ? sedangRollback
                                                    ? 'Rollback sedang berjalan'
                                                    : modePemulihan
                                                      ? 'Pemulihan database sedang berjalan'
                                                      : 'Pembaruan sedang berjalan'
                                                : proses.state === 'success'
                                                  ? proses.mode === 'rollback'
                                                      ? 'Rollback berhasil'
                                                      : modePemulihan
                                                        ? 'Pemulihan database berhasil'
                                                        : 'Pembaruan berhasil'
                                                  : proses.mode === 'rollback'
                                                    ? 'Rollback gagal'
                                                    : modePemulihan
                                                      ? 'Pemulihan database gagal'
                                                      : rollbackBerhasil
                                                        ? 'Pembaruan gagal, versi sebelumnya dipulihkan'
                                                        : 'Pembaruan gagal'}
                                        </h2>
                                        <Badge
                                            variant={
                                                proses.state === 'success'
                                                    ? 'success'
                                                    : proses.state === 'failed'
                                                      ? 'destructive'
                                                      : 'default'
                                            }
                                        >
                                            {persenProses}%
                                        </Badge>
                                    </div>
                                    <p className="mt-1 text-sm text-muted-foreground">
                                        {proses.step}
                                        {proses.error && !rollbackBerhasil && !sedangRollback
                                            ? ` — ${proses.error}`
                                            : ''}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {proses.state === 'success' && (
                                    <Button variant="outline" size="sm" onClick={() => router.reload()}>
                                        <RefreshCw />
                                        Muat Ulang Halaman
                                    </Button>
                                )}
                                {proses.state === 'failed' && bisa_update && bisa_rollback && !rollbackBerhasil && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setKonfirmasiRollback(true)}
                                        disabled={sedangBerjalan}
                                    >
                                        <RotateCcw />
                                        {proses.mode === 'rollback'
                                            ? 'Coba Rollback Lagi'
                                            : 'Kembalikan Versi Sebelumnya'}
                                    </Button>
                                )}
                                {proses.state === 'failed' && bisa_update && (
                                    <Button size="sm" onClick={mulaiUpdate}>
                                        <Play />
                                        Coba Lagi
                                    </Button>
                                )}
                            </div>
                        </div>

                        <div className="mt-4 space-y-2">
                            <div className="relative h-2.5 overflow-hidden rounded-full bg-muted">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${
                                        proses.state === 'success'
                                            ? 'bg-success'
                                            : proses.state === 'failed'
                                              ? 'bg-destructive'
                                              : 'bg-primary'
                                    }`}
                                    style={{ width: `${persenProses}%` }}
                                />
                                {sedangBerjalan && (
                                    <div className="absolute inset-0 animate-pulse bg-primary/20" aria-hidden="true" />
                                )}
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                                <span>
                                    {proses.state === 'running'
                                        ? 'Sedang diproses, jangan tutup halaman ini...'
                                        : proses.state === 'success'
                                          ? 'Proses selesai.'
                                          : 'Proses gagal.'}
                                </span>
                                <span className="font-medium tabular-nums">{persenProses}%</span>
                            </div>
                            {terputus && (
                                <p className="flex items-center gap-1.5 text-xs text-warning">
                                    <WifiOff className="size-3.5" />
                                    Koneksi terputus sementara karena server sedang restart. Menunggu server kembali...
                                </p>
                            )}
                        </div>

                        {proses.rollback && (
                            <div
                                className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-sm ${
                                    rollbackBerhasil
                                        ? 'border-success/40 bg-success/10 text-success'
                                        : sedangRollback
                                          ? 'border-primary/40 bg-primary/5 text-foreground'
                                          : 'border-destructive/40 bg-destructive/10 text-destructive'
                                }`}
                            >
                                {rollbackBerhasil ? (
                                    <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                                ) : sedangRollback ? (
                                    <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin" />
                                ) : (
                                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                                )}
                                <span>{proses.rollback}</span>
                            </div>
                        )}

                        <details className="mt-4" open={proses.state === 'failed'}>
                            <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
                                Lihat log pembaruan
                            </summary>
                            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-200">
                                {proses.log.length === 0 ? (
                                    <div>Menunggu log...</div>
                                ) : (
                                    proses.log.map((baris, index) => (
                                        <div key={index} className="whitespace-pre-wrap break-all">
                                            {baris}
                                        </div>
                                    ))
                                )}
                            </div>
                        </details>

                        {proses.state === 'running' && (
                            <p className="mt-3 text-xs text-muted-foreground">
                                {sedangRollback
                                    ? 'Aplikasi sedang dikembalikan ke versi sebelumnya. Server akan menyala kembali otomatis setelah rollback selesai.'
                                    : `Server akan restart otomatis ${
                                          terpasang
                                              ? 'setelah installer selesai dipasang.'
                                              : 'setelah proses build selesai.'
                                      } Jika pembaruan gagal, versi sebelumnya akan dipulihkan otomatis.`}
                            </p>
                        )}
                    </div>
                )}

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
                                          ? terpasang
                                              ? 'Versi baru sudah tersedia. Klik Unduh & Pasang Update untuk memasangnya otomatis.'
                                              : 'Versi baru sudah tersedia. Klik Update Sekarang untuk memasangnya secara otomatis.'
                                          : status === 'latest'
                                            ? 'Tidak ada versi baru yang perlu dipasang saat ini.'
                                            : terpasang
                                              ? 'Repositori belum memiliki rilis GitHub yang bisa dibandingkan. Pembaruan otomatis memerlukan rilis yang menyertakan installer KOPINKA-Setup.'
                                              : 'Repositori belum memiliki rilis atau tag yang bisa dibandingkan. Pembaruan satu klik tetap bisa dijalankan. Jika repositori bersifat privat, atur GITHUB_TOKEN pada server agar versi terbaru dapat diperiksa otomatis.'}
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

                <Card>
                    <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Database className="size-4 text-primary" />
                                Cadangan Database
                            </CardTitle>
                            <CardDescription>
                                Cadangan dibuat otomatis sebelum pembaruan dijalankan. Unduh cadangan untuk penyimpanan
                                luar, pulihkan dari cadangan yang tersedia, atau unggah berkas cadangan .dump yang
                                pernah diunduh.
                            </CardDescription>
                        </div>
                        {bisa_update && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={buatCadangan}
                                disabled={membuatCadangan || sedangBerjalan}
                            >
                                {membuatCadangan ? <Loader2 className="animate-spin" /> : <Database />}
                                {membuatCadangan ? 'Membuat Cadangan...' : 'Buat Cadangan'}
                            </Button>
                        )}
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3 text-xs leading-relaxed text-muted-foreground">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                            <span>
                                Pemulihan akan mengganti seluruh data saat ini dengan isi cadangan. Sistem membuat
                                cadangan pengaman terlebih dahulu dan menjalankan ulang server setelah pemulihan.
                            </span>
                        </div>

                        {!bisa_update && (
                            <p className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                                Hanya administrator yang dapat membuat, mengunduh, atau memulihkan cadangan database.
                            </p>
                        )}

                        {bisa_update && (
                            <div className="rounded-lg border border-dashed p-3">
                                <div className="flex items-start gap-2">
                                    <Upload className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <div className="min-w-0 flex-1 space-y-2">
                                        <div>
                                            <p className="text-sm font-medium">Pulihkan dari berkas cadangan</p>
                                            <p className="text-xs text-muted-foreground">
                                                Pilih berkas <span className="font-mono">.dump</span> yang pernah
                                                diunduh dari halaman ini (maksimal 512 MB). Berkas akan diunggah lalu
                                                dipulihkan dengan cadangan pengaman otomatis.
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <input
                                                type="file"
                                                accept=".dump"
                                                disabled={sedangBerjalan || mengunggah}
                                                onChange={(event) => {
                                                    setBerkasUnggahan(event.target.files?.[0] ?? null);
                                                }}
                                                className="block min-w-0 flex-1 text-xs text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted"
                                            />
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                disabled={!berkasUnggahan || sedangBerjalan || mengunggah}
                                                onClick={() => {
                                                    if (!berkasUnggahan) return;
                                                    setKonfirmasi({ aksi: 'unggah', nama: berkasUnggahan.name });
                                                }}
                                            >
                                                {mengunggah ? <Loader2 className="animate-spin" /> : <Upload />}
                                                {mengunggah ? 'Mengunggah...' : 'Unggah & Pulihkan'}
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {backups.length === 0 ? (
                            <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                                Belum ada cadangan database. Cadangan pertama akan dibuat otomatis saat pembaruan
                                dijalankan.
                            </p>
                        ) : (
                            <ul className="divide-y divide-border rounded-lg border">
                                {backups.map((backup) => (
                                    <li key={backup.nama} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                            <Database className="size-4" />
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate font-mono text-xs font-medium" title={backup.nama}>
                                                {backup.nama}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {backup.keterangan} · {formatTime(backup.dibuat)} ·{' '}
                                                {backup.ukuran_label}
                                            </p>
                                        </div>
                                        {bisa_update && (
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    asChild
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-muted-foreground hover:text-primary"
                                                    title="Unduh cadangan"
                                                >
                                                    <a
                                                        href={`/pembaruan/backup/${encodeURIComponent(backup.nama)}/unduh`}
                                                        aria-label="Unduh cadangan"
                                                    >
                                                        <Download />
                                                    </a>
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() =>
                                                        setKonfirmasi({ aksi: 'pulihkan', nama: backup.nama })
                                                    }
                                                    disabled={sedangBerjalan}
                                                >
                                                    <RotateCcw />
                                                    Pulihkan
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    title="Hapus cadangan"
                                                    aria-label="Hapus cadangan"
                                                    onClick={() => setKonfirmasi({ aksi: 'hapus', nama: backup.nama })}
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </CardContent>
                </Card>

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
                                {terpasang ? (
                                    <>
                                        Klik{' '}
                                        <span className="font-medium text-foreground">Unduh &amp; Pasang Update</span>{' '}
                                        untuk menjalankan semua langkah ini otomatis. Langkah di bawah menggambarkan
                                        proses yang berjalan di server.
                                    </>
                                ) : (
                                    <>
                                        Klik <span className="font-medium text-foreground">Update Sekarang</span> untuk
                                        menjalankan semua langkah ini otomatis. Panduan manual di bawah tersedia sebagai
                                        cadangan.
                                    </>
                                )}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {!bisa_update && (
                                <div className="flex items-start gap-2 rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <span>
                                        Pembaruan otomatis hanya dapat dijalankan oleh administrator. Hubungi
                                        administrator apabila aplikasi perlu diperbarui.
                                    </span>
                                </div>
                            )}

                            <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/5 p-3 text-xs leading-relaxed text-muted-foreground">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                                <span>
                                    Selalu cadangkan database sebelum memperbarui. Lakukan pembaruan di luar jam
                                    operasional agar pengguna tidak terganggu.
                                </span>
                            </div>

                            <ol className="space-y-3">
                                {langkahAktif.map((langkah, index) => (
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

                <ConfirmDialog
                    open={konfirmasi !== null}
                    onOpenChange={(open) => {
                        if (!open) setKonfirmasi(null);
                    }}
                    onConfirm={jalankanKonfirmasi}
                    title={
                        konfirmasi?.aksi === 'pulihkan'
                            ? 'Pulihkan Database'
                            : konfirmasi?.aksi === 'unggah'
                              ? 'Unggah & Pulihkan Database'
                              : 'Hapus Cadangan'
                    }
                    description={
                        konfirmasi?.aksi === 'pulihkan'
                            ? `Seluruh data saat ini akan diganti dengan isi cadangan ${konfirmasi.nama}. Cadangan pengaman akan dibuat otomatis sebelum pemulihan. Lanjutkan?`
                            : konfirmasi?.aksi === 'unggah'
                              ? `Berkas ${konfirmasi.nama} akan diunggah dan seluruh data saat ini diganti dengan isinya. Cadangan pengaman akan dibuat otomatis sebelum pemulihan. Lanjutkan?`
                              : `Cadangan ${konfirmasi?.nama ?? ''} akan dihapus permanen. Lanjutkan?`
                    }
                    confirmLabel={
                        konfirmasi?.aksi === 'pulihkan'
                            ? 'Pulihkan'
                            : konfirmasi?.aksi === 'unggah'
                              ? 'Unggah & Pulihkan'
                              : 'Hapus'
                    }
                />

                <ConfirmDialog
                    open={konfirmasiRollback}
                    onOpenChange={setKonfirmasiRollback}
                    onConfirm={mulaiRollback}
                    title="Kembalikan ke Versi Sebelumnya"
                    description="Aplikasi dan database akan dikembalikan ke kondisi sebelum pembaruan terakhir. Perubahan data yang dibuat setelah pembaruan akan hilang. Lanjutkan?"
                    confirmLabel="Rollback Sekarang"
                />
            </div>
        </>
    );
}
