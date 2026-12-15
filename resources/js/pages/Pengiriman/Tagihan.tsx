import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, FileText, Printer } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { MONTHS_ID, formatDateShort } from '@/lib/utils';
import { namaBulan, periodeRomawi } from '@/lib/periode';

const now = new Date();
const currentYear = now.getFullYear();
const TAHUN_OPTIONS = Array.from({ length: 8 }, (_, index) => currentYear - 5 + index);

interface PengirimanOption {
    id: number;
    no_sjn: string;
    no_permintaan: string;
    tanggal_kirim: string;
}

interface BakpForm {
    nomor: string;
    tanggal: string;
    no_sp_po: string;
    adendum: string;
}

const emptyBakp: BakpForm = {
    nomor: '',
    tanggal: '',
    no_sp_po: '',
    adendum: '',
};

export default function Tagihan({ pengiriman }: { pengiriman: PengirimanOption[] }) {
    const [bulan, setBulan] = useState(now.getMonth() + 1);
    const [periode, setPeriode] = useState(1);
    const [tahun, setTahun] = useState(currentYear);
    const [selected, setSelected] = useState<number[]>([]);
    const [showBakp, setShowBakp] = useState(false);
    const [bakp, setBakp] = useState<BakpForm>(emptyBakp);

    const selectedIds = selected;
    const allSelected = pengiriman.length > 0 && selected.length === pengiriman.length;

    const periodeText =
        periode === 1 ? 'tanggal 1 s/d 15' : periode === 2 ? 'tanggal 16 s/d akhir bulan' : '1 bulan penuh';

    const toggle = (id: number) => {
        setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
    };

    const toggleAll = () => {
        setSelected(allSelected ? [] : pengiriman.map((item) => item.id));
    };

    const buildParams = () => {
        const params = new URLSearchParams({
            bulan: String(bulan),
            periode: String(periode),
            tahun: String(tahun),
        });

        if (selectedIds.length > 0) {
            params.set('ids', selectedIds.join(','));
        }

        return params.toString();
    };

    const cetakTagihan = () => {
        router.get(`/pengiriman/tagihan/cetak?${buildParams()}`);
    };

    const cetakBakp = () => {
        const params = new URLSearchParams(buildParams());
        Object.entries(bakp).forEach(([key, value]) => params.set(key, value));
        router.get(`/pengiriman/bakp/cetak?${params.toString()}`);
    };

    const setBakpField = (key: keyof BakpForm, value: string) => {
        setBakp((current) => ({ ...current, [key]: value }));
    };

    return (
        <div className="space-y-6">
            <Head title="Cetak Tagihan & BAKP" />
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button asChild variant="outline" size="icon">
                        <Link href="/pengiriman">
                            <ArrowLeft />
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">Cetak Tagihan &amp; BAKP</h1>
                        <p className="text-sm text-muted-foreground">
                            Rekap tagihan ATK PT INKA dan Berita Acara Kemajuan Pekerjaan berdasarkan periode
                            pengiriman.
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" onClick={() => setShowBakp(true)}>
                        <FileText />
                        Cetak BAKP
                    </Button>
                    <Button onClick={cetakTagihan}>
                        <Printer />
                        Cetak Tagihan
                    </Button>
                </div>
            </div>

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
                            <option value={3}>1 Bulan Penuh (tanggal 1 s/d akhir bulan)</option>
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
                    Data diambil dari pengiriman (SJN) tanggal kirim {periodeText} {namaBulan(bulan)} {tahun}
                    {periode === 3 ? '' : ` — periode ${periodeRomawi(periode)}`}.
                </p>

                <div className="mt-5 border-t pt-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-sm font-medium">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                onChange={toggleAll}
                                disabled={pengiriman.length === 0}
                            />
                            Pilih semua pengiriman
                        </label>
                        <span className="text-sm text-muted-foreground">
                            {selectedIds.length === 0
                                ? `Belum ada SJN dipilih — cetak mengikuti periode`
                                : `${selectedIds.length} dari ${pengiriman.length} SJN dipilih`}
                        </span>
                    </div>

                    <div className="max-h-72 overflow-y-auto rounded-lg border">
                        <table className="min-w-full divide-y divide-border">
                            <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                                <tr>
                                    <th className="w-10 px-3 py-2" />
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        No. SJN
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        No. Permintaan
                                    </th>
                                    <th className="px-3 py-2 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        Tanggal Kirim
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {pengiriman.length === 0 ? (
                                    <tr>
                                        <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted-foreground">
                                            Belum ada data pengiriman.
                                        </td>
                                    </tr>
                                ) : (
                                    pengiriman.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="cursor-pointer transition-colors hover:bg-muted/50"
                                            onClick={() => toggle(item.id)}
                                        >
                                            <td className="px-3 py-2">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(item.id)}
                                                    onChange={() => toggle(item.id)}
                                                    onClick={(event) => event.stopPropagation()}
                                                    aria-label={`Pilih ${item.no_sjn}`}
                                                />
                                            </td>
                                            <td className="px-3 py-2 text-sm font-medium text-foreground">
                                                {item.no_sjn}
                                            </td>
                                            <td className="px-3 py-2 text-sm text-foreground">{item.no_permintaan}</td>
                                            <td className="px-3 py-2 text-sm text-foreground">
                                                {formatDateShort(item.tanggal_kirim)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Daftar menampilkan semua SJN. Tanpa centang, cetak mengikuti filter periode di atas. Centang
                        satu atau beberapa SJN untuk mencetak data pilihan saja (bisa lintas periode).
                    </p>
                </div>
            </div>

            <Dialog open={showBakp} onOpenChange={setShowBakp}>
                <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Data BAKP</DialogTitle>
                        <DialogDescription>
                            Lengkapi nomor dan tanggal kontrak. Grand Total akan otomatis mengikuti tagihan periode{' '}
                            {namaBulan(bulan)} {periode === 3 ? tahun : `${periodeRomawi(periode)} ${tahun}`}
                            {selectedIds.length > 0 ? ` untuk ${selectedIds.length} SJN terpilih` : ''}. Tanggal Dimulai
                            dan Tanggal Selesai otomatis mengikuti tanggal kirim SJN yang dicetak.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="nomor">Nomor BAKP</Label>
                            <Input
                                id="nomor"
                                value={bakp.nomor}
                                onChange={(event) => setBakpField('nomor', event.target.value)}
                                placeholder="Kosongkan jika ditulis tangan"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="tanggal">Tanggal BAKP</Label>
                            <Input
                                id="tanggal"
                                type="date"
                                value={bakp.tanggal}
                                onChange={(event) => setBakpField('tanggal', event.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="no_sp_po">No. SP/ PO</Label>
                            <Input
                                id="no_sp_po"
                                value={bakp.no_sp_po}
                                onChange={(event) => setBakpField('no_sp_po', event.target.value)}
                                placeholder="Nomor SP/PO terkait"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="adendum">Adendum No</Label>
                            <Input
                                id="adendum"
                                value={bakp.adendum}
                                onChange={(event) => setBakpField('adendum', event.target.value)}
                                placeholder="Kosongkan jika tidak ada"
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowBakp(false)}>
                            Batal
                        </Button>
                        <Button onClick={cetakBakp}>
                            <Printer />
                            Cetak BAKP
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
