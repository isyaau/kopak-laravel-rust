import React from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowUpRight,
    CalendarDays,
    CheckCircle2,
    ClipboardList,
    Clock,
    Download,
    Package,
    Plus,
    RefreshCw,
    Send,
    ShoppingCart,
    TrendingUp,
    Truck,
    Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { formatDate, formatNumber, formatRupiah } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { StatCard } from '@/components/dashboard/stat-card';
import { RecentTransactions, type Transaction } from '@/components/dashboard/recent-transactions';

interface DashboardStats {
    nilai_kontrak: number;
    nilai_kontrak_bulan_ini: number;
    nilai_modal: number;
    nilai_modal_bulan_ini: number;
    keuntungan: number;
    margin_persen: number;
    jumlah_permintaan: number;
    jumlah_permintaan_bulan_ini: number;
    qty_barang_masuk: number;
    qty_barang_masuk_bulan_ini: number;
    jumlah_retur: number;
    jumlah_retur_bulan_ini: number;
    jumlah_pengiriman: number;
    permintaan_selesai: number;
    permintaan_berjalan: number;
    pemenuhan_persen: number;
    total_qty_permintaan: number;
    total_qty_dikirim: number;
    total_sisa: number;
}

interface TrendPoint {
    bulan: string;
    pembelian: number;
    permintaan: number;
}

interface DivisiStat {
    divisi: string;
    jumlah_permintaan: number;
    qty_diminta: number;
    qty_dikirim: number;
    sisa: number;
    pemenuhan: number;
}

interface Activity {
    kind: string;
    title: string;
    detail: string;
    tanggal: string;
}

interface PemenuhanRow {
    id: number;
    nomor_nemo: string;
    divisi: string;
    tanggal: string;
    qty: number;
    dikirim: number;
    sisa: number;
    pemenuhan: number;
}

interface Props {
    laravelVersion: string;
    stats: DashboardStats;
    trend: TrendPoint[];
    divisi_stats: DivisiStat[];
    recent_pembelian: Transaction[];
    activities: Activity[];
    pemenuhan: PemenuhanRow[];
}

const activityMeta: Record<string, { icon: LucideIcon; tone: string }> = {
    permintaan: { icon: ClipboardList, tone: 'text-primary' },
    pembelian: { icon: ShoppingCart, tone: 'text-success' },
    pengiriman: { icon: Truck, tone: 'text-warning' },
    retur: { icon: RefreshCw, tone: 'text-destructive' },
};

function compactRupiah(value: number) {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)} M`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)} jt`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(0)} rb`;

    return String(value);
}

function persenLabel(value: number) {
    return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

function progressTone(value: number) {
    if (value >= 100) return 'bg-success';
    if (value > 0) return 'bg-warning';

    return 'bg-muted-foreground/40';
}

function greetingByHour(hour: number) {
    if (hour < 11) return 'pagi';
    if (hour < 15) return 'siang';
    if (hour < 19) return 'sore';

    return 'malam';
}

export default function Welcome({
    laravelVersion,
    stats,
    trend,
    divisi_stats,
    recent_pembelian,
    activities,
    pemenuhan,
}: Props) {
    const { props } = usePage();
    const authUser = (props.auth as { user?: { name?: string } } | undefined)?.user;
    const firstName = authUser?.name?.split(' ')[0] ?? 'Administrator';
    const now = new Date();
    const greeting = greetingByHour(now.getHours());
    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(now);

    const outstanding = pemenuhan.filter((row) => row.sisa > 0);

    return (
        <>
            <Head title="Dashboard Pengadaan" />

            <div className="space-y-6">
                <div className="relative overflow-hidden rounded-2xl border shadow-sm">
                    <img
                        src="/images/panel-hero.jpg"
                        alt="Ruang kerja pengadaan"
                        className="absolute inset-0 size-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/10" />

                    <div className="relative flex flex-col gap-6 p-6 text-white md:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-white/75">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 ring-1 ring-white/20">
                                        <span className="size-1.5 rounded-full bg-emerald-400" /> Pusat · Online
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <CalendarDays className="size-3.5" /> {todayLabel}
                                    </span>
                                </div>
                                <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
                                    Selamat {greeting}, {firstName}
                                </h1>
                                <p className="max-w-xl text-sm leading-relaxed text-white/80">
                                    Ringkasan operasional pengadaan barang &amp; ATK koperasi langsung dari database.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                                >
                                    <Link href="/laporan/rekap-permintaan">
                                        <Download />
                                        Unduh Laporan
                                    </Link>
                                </Button>
                                <Button size="sm" asChild className="bg-white text-slate-900 hover:bg-white/90">
                                    <Link href="/permintaan/create">
                                        <Plus />
                                        Buat Permintaan
                                    </Link>
                                </Button>
                            </div>
                        </div>

                        <div className="grid max-w-3xl grid-cols-2 gap-2 sm:grid-cols-4">
                            {[
                                { label: 'Permintaan berjalan', value: formatNumber(stats.permintaan_berjalan) },
                                { label: 'Sisa unit', value: formatNumber(stats.total_sisa) },
                                { label: 'Pemenuhan', value: persenLabel(stats.pemenuhan_persen) },
                                { label: 'Nilai kontrak', value: formatRupiah(stats.nilai_kontrak) },
                            ].map((item) => (
                                <div
                                    key={item.label}
                                    className="rounded-lg bg-white/10 px-3 py-2 ring-1 ring-white/15 backdrop-blur-sm"
                                >
                                    <p className="text-[10px] uppercase tracking-wide text-white/65">{item.label}</p>
                                    <p className="mt-0.5 truncate text-sm font-semibold tabular-nums">{item.value}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <span className="absolute bottom-2 right-3 text-[10px] text-white/50">Foto: Unsplash</span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        title="Keuntungan"
                        value={formatRupiah(stats.keuntungan)}
                        hint={`margin ${persenLabel(stats.margin_persen)} dari nilai kontrak`}
                        icon={Wallet}
                        tone="success"
                    />
                    <StatCard
                        title="Permintaan Barang"
                        value={formatNumber(stats.jumlah_permintaan)}
                        hint={`${stats.jumlah_permintaan_bulan_ini} permintaan bulan ini`}
                        icon={ClipboardList}
                        tone="primary"
                    />
                    <StatCard
                        title="Barang Masuk"
                        value={formatNumber(stats.qty_barang_masuk)}
                        hint={`${formatNumber(stats.qty_barang_masuk_bulan_ini)} unit bulan ini`}
                        icon={Package}
                        tone="warning"
                    />
                    <StatCard
                        title="Retur Diproses"
                        value={formatNumber(stats.jumlah_retur)}
                        hint={`${stats.jumlah_retur_bulan_ini} bulan ini • ${stats.jumlah_pengiriman} pengiriman`}
                        icon={RefreshCw}
                        tone="destructive"
                    />
                </div>

                <Card>
                    <CardHeader className="flex-row flex-wrap items-start justify-between gap-2 space-y-0">
                        <div className="space-y-1">
                            <CardTitle>Analisis Keuntungan</CardTitle>
                            <CardDescription>
                                Selisih harga kontrak (penjualan) dengan harga pembelian (modal) supplier.
                            </CardDescription>
                        </div>
                        <Badge variant="success">
                            <TrendingUp /> {persenLabel(stats.margin_persen)} margin
                        </Badge>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-3">
                            <div className="rounded-lg border bg-muted/20 p-4">
                                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                    Nilai Kontrak (Penjualan)
                                </p>
                                <p className="mt-1 text-xl font-semibold tabular-nums">
                                    {formatRupiah(stats.nilai_kontrak)}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {formatRupiah(stats.nilai_kontrak_bulan_ini)} bulan ini
                                </p>
                            </div>
                            <div className="rounded-lg border bg-muted/20 p-4">
                                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                                    Harga Pembelian (Modal)
                                </p>
                                <p className="mt-1 text-xl font-semibold tabular-nums">
                                    {formatRupiah(stats.nilai_modal)}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {formatRupiah(stats.nilai_modal_bulan_ini)} bulan ini
                                </p>
                            </div>
                            <div className="rounded-lg border border-success/30 bg-success/5 p-4">
                                <p className="text-xs uppercase tracking-wide text-muted-foreground">Keuntungan</p>
                                <p className="mt-1 text-xl font-semibold tabular-nums text-success">
                                    {formatRupiah(stats.keuntungan)}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    margin {persenLabel(stats.margin_persen)}
                                </p>
                            </div>
                        </div>
                        <div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                                <div
                                    className="h-full rounded-full bg-success"
                                    style={{ width: `${Math.min(100, Math.max(0, stats.margin_persen))}%` }}
                                />
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Margin {persenLabel(stats.margin_persen)} dari total nilai kontrak yang dijual.
                            </p>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <Card className="xl:col-span-2">
                        <CardHeader className="flex-row items-start justify-between space-y-0">
                            <div className="space-y-1">
                                <CardTitle>Trend Pengadaan</CardTitle>
                                <CardDescription>
                                    Nilai pembelian dan jumlah permintaan pada periode data terakhir.
                                </CardDescription>
                            </div>
                            <Badge variant="secondary">
                                <TrendingUp /> {trend.length} periode
                            </Badge>
                        </CardHeader>
                        <CardContent>
                            {trend.length === 0 ? (
                                <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">
                                    Belum ada data pembelian atau permintaan.
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height={280}>
                                    <ComposedChart data={trend} margin={{ left: -8, right: 8, top: 8 }}>
                                        <defs>
                                            <linearGradient id="fillPembelian" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                                                <stop
                                                    offset="95%"
                                                    stopColor="var(--color-primary)"
                                                    stopOpacity={0.02}
                                                />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid
                                            strokeDasharray="3 3"
                                            vertical={false}
                                            stroke="var(--color-border)"
                                        />
                                        <XAxis dataKey="bulan" tickLine={false} axisLine={false} fontSize={12} />
                                        <YAxis
                                            yAxisId="left"
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={11}
                                            tickFormatter={(value: number) => compactRupiah(value)}
                                        />
                                        <YAxis
                                            yAxisId="right"
                                            orientation="right"
                                            tickLine={false}
                                            axisLine={false}
                                            fontSize={11}
                                            allowDecimals={false}
                                        />
                                        <Tooltip
                                            formatter={(value) => formatNumber(Number(value))}
                                            contentStyle={{
                                                borderRadius: 12,
                                                border: '1px solid var(--color-border)',
                                                background: 'var(--color-card)',
                                                fontSize: 12,
                                            }}
                                        />
                                        <Area
                                            yAxisId="left"
                                            type="monotone"
                                            dataKey="pembelian"
                                            stroke="var(--color-primary)"
                                            strokeWidth={2}
                                            fill="url(#fillPembelian)"
                                            name="Nilai Pembelian"
                                        />
                                        <Line
                                            yAxisId="right"
                                            type="monotone"
                                            dataKey="permintaan"
                                            stroke="var(--color-success)"
                                            strokeWidth={2}
                                            dot={{ r: 3 }}
                                            name="Jumlah Permintaan"
                                        />
                                    </ComposedChart>
                                </ResponsiveContainer>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle>Ringkasan Pemenuhan</CardTitle>
                            <CardDescription>Realisasi pengiriman terhadap permintaan.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <div className="flex items-end justify-between">
                                    <span className="text-3xl font-semibold tabular-nums">
                                        {persenLabel(stats.pemenuhan_persen)}
                                    </span>
                                    <Badge variant={stats.permintaan_selesai > 0 ? 'success' : 'warning'}>
                                        <CheckCircle2 /> {stats.permintaan_selesai} selesai
                                    </Badge>
                                </div>
                                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                        className={`h-full rounded-full ${progressTone(stats.pemenuhan_persen)}`}
                                        style={{ width: `${Math.min(100, Math.max(0, stats.pemenuhan_persen))}%` }}
                                    />
                                </div>
                                <p className="mt-2 text-xs text-muted-foreground">
                                    {formatNumber(stats.total_qty_dikirim)} dari{' '}
                                    {formatNumber(stats.total_qty_permintaan)} unit terkirim • sisa{' '}
                                    {formatNumber(stats.total_sisa)} unit
                                </p>
                            </div>
                            <Separator />
                            <div className="space-y-3">
                                {divisi_stats.length === 0 ? (
                                    <p className="text-sm text-muted-foreground">Belum ada data divisi.</p>
                                ) : (
                                    divisi_stats.slice(0, 4).map((item) => (
                                        <div key={item.divisi} className="space-y-1.5">
                                            <div className="flex items-center justify-between gap-2 text-sm">
                                                <span className="truncate font-medium">{item.divisi}</span>
                                                <span className="shrink-0 tabular-nums text-muted-foreground">
                                                    {persenLabel(item.pemenuhan)}
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                                <div
                                                    className={`h-full rounded-full ${progressTone(item.pemenuhan)}`}
                                                    style={{
                                                        width: `${Math.min(100, Math.max(0, item.pemenuhan))}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                            <Separator />
                            <div className="space-y-3">
                                <div className="flex items-center gap-3 text-sm">
                                    <CheckCircle2 className="size-4 text-success" />
                                    <span className="flex-1">Permintaan selesai</span>
                                    <span className="font-semibold tabular-nums">{stats.permintaan_selesai}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm">
                                    <Clock className="size-4 text-warning" />
                                    <span className="flex-1">Permintaan berjalan</span>
                                    <span className="font-semibold tabular-nums">{stats.permintaan_berjalan}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                        <div className="space-y-1">
                            <CardTitle>Rekap Pemenuhan Permintaan</CardTitle>
                            <CardDescription>
                                Permintaan yang belum terpenuhi penuh, diurutkan dari sisa terbesar.
                            </CardDescription>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                            <Link href="/laporan/rekap-permintaan">
                                Lihat rekap lengkap
                                <ArrowUpRight />
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto rounded-lg border">
                            <table className="min-w-full divide-y divide-border">
                                <thead className="bg-muted/50">
                                    <tr>
                                        {[
                                            'No. Memo',
                                            'Divisi',
                                            'Tanggal',
                                            'Qty',
                                            'Terkirim',
                                            'Sisa',
                                            'Pemenuhan',
                                            'Aksi',
                                        ].map((heading) => (
                                            <th
                                                key={heading}
                                                className="whitespace-nowrap px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                                            >
                                                {heading}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {outstanding.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="px-4 py-8 text-center text-sm text-muted-foreground"
                                            >
                                                {pemenuhan.length === 0
                                                    ? 'Belum ada data permintaan.'
                                                    : 'Semua permintaan sudah terpenuhi penuh.'}
                                            </td>
                                        </tr>
                                    ) : (
                                        outstanding.slice(0, 6).map((row) => (
                                            <tr key={row.id} className="transition-colors hover:bg-muted/50">
                                                <td className="whitespace-nowrap px-3 py-2 text-sm font-medium">
                                                    {row.nomor_nemo}
                                                </td>
                                                <td className="px-3 py-2 text-sm">{row.divisi}</td>
                                                <td className="whitespace-nowrap px-3 py-2 text-sm">
                                                    {formatDate(row.tanggal)}
                                                </td>
                                                <td className="px-3 py-2 text-sm tabular-nums">
                                                    {formatNumber(row.qty)}
                                                </td>
                                                <td className="px-3 py-2 text-sm tabular-nums font-medium text-success">
                                                    {formatNumber(row.dikirim)}
                                                </td>
                                                <td className="px-3 py-2 text-sm tabular-nums font-medium text-destructive">
                                                    {formatNumber(row.sisa)}
                                                </td>
                                                <td className="px-3 py-2 text-sm">
                                                    <div className="flex min-w-28 items-center gap-2">
                                                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                                            <div
                                                                className={`h-full rounded-full ${progressTone(row.pemenuhan)}`}
                                                                style={{
                                                                    width: `${Math.min(100, Math.max(0, row.pemenuhan))}%`,
                                                                }}
                                                            />
                                                        </div>
                                                        <span className="w-11 text-right text-xs tabular-nums text-muted-foreground">
                                                            {persenLabel(row.pemenuhan)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2">
                                                    <Button asChild variant="outline" size="sm">
                                                        <Link
                                                            href={`/pengiriman/create?permintaan=${encodeURIComponent(row.nomor_nemo)}`}
                                                            title={`Buat pengiriman untuk ${row.nomor_nemo}`}
                                                        >
                                                            <Send />
                                                            Kirim
                                                        </Link>
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <Card className="xl:col-span-2">
                        <CardHeader className="flex-row items-center justify-between space-y-0">
                            <div className="space-y-1">
                                <CardTitle>Pembelian Terbaru</CardTitle>
                                <CardDescription>Purchase order terbaru beserta nilai kontraknya.</CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" asChild>
                                <Link href="/pembelian">Lihat semua</Link>
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <RecentTransactions data={recent_pembelian} />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Aktivitas Terbaru</CardTitle>
                            <CardDescription>Pembaruan dari seluruh modul pengadaan.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {activities.length === 0 ? (
                                <p className="text-sm text-muted-foreground">Belum ada aktivitas.</p>
                            ) : (
                                activities.map((item) => {
                                    const meta = activityMeta[item.kind] ?? {
                                        icon: ClipboardList,
                                        tone: 'text-muted-foreground',
                                    };
                                    const Icon = meta.icon;

                                    return (
                                        <div key={`${item.kind}-${item.title}`} className="flex items-start gap-3">
                                            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                                                <Icon className={`size-4 ${meta.tone}`} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium leading-tight">{item.title}</p>
                                                <p className="text-xs text-muted-foreground">{item.detail}</p>
                                            </div>
                                            <span className="whitespace-nowrap text-xs text-muted-foreground">
                                                {formatDate(item.tanggal)}
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                            <Separator />
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <CalendarDays className="size-3.5" />
                                Data langsung dari database
                                <Clock className="ml-auto size-3.5" />v{laravelVersion}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}
