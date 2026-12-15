import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Printer } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { MONTHS_ID, formatDate } from '@/lib/utils';

interface Pembelian {
    id: number;
    no_po: string;
    tanggal_po: string;
    nama_supplier: string;
}

interface Props {
    pembelian: Pembelian[];
}

type Mode = 'po' | 'periode';

const currentYear = new Date().getFullYear();
const TAHUN_OPTIONS = Array.from({ length: 8 }, (_, index) => currentYear - 5 + index);

export default function Kasbon({ pembelian }: Props) {
    const [mode, setMode] = useState<Mode>('po');
    const [selected, setSelected] = useState<number[]>([]);
    const [bulan, setBulan] = useState(new Date().getMonth() + 1);
    const [periode, setPeriode] = useState(1);
    const [tahun, setTahun] = useState(currentYear);

    const allSelected = pembelian.length > 0 && pembelian.every((item) => selected.includes(item.id));

    const selectedLabel = useMemo(() => {
        if (selected.length === 0) return 'Belum ada PO dipilih';

        return `${selected.length} PO dipilih`;
    }, [selected.length]);

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const toggleAll = () => {
        setSelected(allSelected ? [] : pembelian.map((item) => item.id));
    };

    const submit = () => {
        if (mode === 'po') {
            if (selected.length === 0) return;
            router.get(`/pembelian/kasbon/cetak?ids=${selected.join(',')}`);
            return;
        }

        router.get(`/pembelian/kasbon/cetak?bulan=${bulan}&periode=${periode}&tahun=${tahun}`);
    };

    const disabled = mode === 'po' && selected.length === 0;

    return (
        <div className="space-y-6">
            <Head title="Cetak Kasbon" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button asChild variant="outline" size="icon">
                        <Link href="/pembelian">
                            <ArrowLeft />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Cetak Kasbon</h1>
                        <p className="text-sm text-muted-foreground">
                            Rekap pengajuan kasbon pengadaan dari beberapa PO atau berdasarkan periode.
                        </p>
                    </div>
                </div>
                <Button onClick={submit} disabled={disabled}>
                    <Printer />
                    Cetak Kasbon
                </Button>
            </div>

            <div className="flex flex-wrap gap-2">
                <ModeButton active={mode === 'po'} onClick={() => setMode('po')}>
                    Berdasarkan Pilihan PO
                </ModeButton>
                <ModeButton active={mode === 'periode'} onClick={() => setMode('periode')}>
                    Berdasarkan Filter Periode
                </ModeButton>
            </div>

            {mode === 'po' ? (
                <div className="rounded-xl border bg-card shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
                        <label className="flex items-center gap-2 text-sm font-medium">
                            <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                            Pilih semua PO
                        </label>
                        <span className="text-sm text-muted-foreground">{selectedLabel}</span>
                    </div>
                    <div className="max-h-[28rem] overflow-y-auto">
                        <table className="min-w-full divide-y divide-border">
                            <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                                <tr>
                                    <th className="w-10 px-3 py-2" />
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        No PO
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        Tanggal PO
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        Supplier
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {pembelian.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-4 py-10 text-center text-sm text-muted-foreground"
                                        >
                                            Belum ada data pembelian.
                                        </td>
                                    </tr>
                                ) : (
                                    pembelian.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="cursor-pointer transition-colors hover:bg-muted/50"
                                            onClick={() => toggle(item.id)}
                                        >
                                            <td className="px-3 py-2">
                                                <input
                                                    type="checkbox"
                                                    checked={selected.includes(item.id)}
                                                    onChange={() => toggle(item.id)}
                                                    onClick={(event) => event.stopPropagation()}
                                                    aria-label={`Pilih ${item.no_po}`}
                                                />
                                            </td>
                                            <td className="px-3 py-2 text-sm font-medium text-foreground">
                                                {item.no_po}
                                            </td>
                                            <td className="px-3 py-2 text-sm text-foreground">
                                                {formatDate(item.tanggal_po)}
                                            </td>
                                            <td className="px-3 py-2 text-sm text-foreground">{item.nama_supplier}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div className="space-y-2">
                            <Label htmlFor="bulan">Bulan</Label>
                            <Select id="bulan" value={bulan} onChange={(event) => setBulan(Number(event.target.value))}>
                                {MONTHS_ID.map((nama, index) => (
                                    <option key={nama} value={index + 1}>
                                        {nama}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="periode">Periode</Label>
                            <Select
                                id="periode"
                                value={periode}
                                onChange={(event) => setPeriode(Number(event.target.value))}
                            >
                                <option value={1}>Periode I (tanggal 1 s/d 15)</option>
                                <option value={2}>Periode II (tanggal 16 s/d akhir bulan)</option>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tahun">Tahun</Label>
                            <Select id="tahun" value={tahun} onChange={(event) => setTahun(Number(event.target.value))}>
                                {TAHUN_OPTIONS.map((option) => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>
                    <p className="mt-4 text-sm text-muted-foreground">
                        Rentang: {MONTHS_ID[bulan - 1]}{' '}
                        {periode === 1 ? 'tanggal 1 s/d 15' : 'tanggal 16 s/d akhir bulan'} {tahun}.
                    </p>
                </div>
            )}
        </div>
    );
}

function ModeButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Button variant={active ? 'default' : 'outline'} onClick={onClick}>
            {children}
        </Button>
    );
}
