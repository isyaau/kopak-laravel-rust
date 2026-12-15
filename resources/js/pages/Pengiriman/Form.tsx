import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { previewDocumentNumber } from '@/lib/nomor';

interface Barang {
    id: number;
    kode_barang: string;
    kode_barang_kontrak: string | null;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
}

interface DetailItem {
    kode_barang_kontrak: string;
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    harga_vendor: number;
    harga_kontrak: number;
    qty_permintaan: number;
    qty_kirim: number;
    stok: number;
    status_barang: string;
    keterangan: string;
}

interface Permintaan {
    id: number;
    nomor_nemo: string;
}

interface PermintaanItem {
    kode_barang: string;
    nama_barang: string;
    satuan: string;
    qty: number;
    keterangan: string | null;
}

interface BarangPengadaan {
    kode_barang: string;
    nama_barang: string;
    id_kategori: number;
}

interface Kategori {
    id: number;
    nama_kategori: string;
}

interface PengirimanForm {
    id?: number;
    no_permintaan: string;
    tanggal: string;
    no_sjn: string;
    tanggal_kirim: string;
}

interface Props {
    pengiriman: PengirimanForm;
    barang: Barang[];
    barang_pengadaan: BarangPengadaan[];
    permintaan: Permintaan[];
    permintaan_items: Record<string, PermintaanItem[]>;
    kategori: Kategori[];
    next_no_sjn_sequence: number;
    detail?: {
        kode_barang_kontrak: string;
        kode_barang: string;
        nama_barang: string;
        satuan: string;
        harga_vendor: number;
        harga_kontrak: number;
        qty_permintaan: number;
        qty_kirim: number;
        keterangan: string | null;
    }[];
}

const inputClass =
    'h-9 w-full rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const cellInputClass =
    'h-8 w-full min-w-24 rounded-md border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Form({
    pengiriman,
    barang,
    barang_pengadaan,
    permintaan,
    permintaan_items,
    kategori,
    next_no_sjn_sequence,
    detail,
}: Props) {
    const initialSjnSequence = pengiriman.id
        ? (/^SJN-(\d+)/.exec(pengiriman.no_sjn ?? '')?.[1] ?? String(next_no_sjn_sequence))
        : String(next_no_sjn_sequence);

    const { data, setData, post, put, processing, errors } = useForm({
        pengiriman: {
            no_permintaan: pengiriman.no_permintaan ?? '',
            tanggal: pengiriman.tanggal ?? '',
            no_sjn: pengiriman.no_sjn ?? '',
            no_sjn_sequence: initialSjnSequence,
            tanggal_kirim: pengiriman.tanggal_kirim ?? '',
        },
        items: (detail ?? []).map((d) => ({
            kode_barang_kontrak: d.kode_barang_kontrak ?? '',
            kode_barang: d.kode_barang ?? '',
            nama_barang: d.nama_barang ?? '',
            satuan: d.satuan ?? '',
            harga_vendor: d.harga_vendor ?? 0,
            harga_kontrak: d.harga_kontrak ?? 0,
            qty_permintaan: d.qty_permintaan ?? 0,
            qty_kirim: d.qty_kirim ?? 0,
            stok: barang.find((b) => b.kode_barang === d.kode_barang)?.stok ?? 0,
            status_barang: barang.find((b) => b.kode_barang === d.kode_barang)?.status_barang ?? '-',
            keterangan: d.keterangan ?? '',
        })) as DetailItem[],
    });

    const setPengiriman = (field: keyof typeof data.pengiriman, value: string) => {
        setData('pengiriman', { ...data.pengiriman, [field]: value });
    };

    const applyPermintaan = (id: number) => {
        const selected = permintaan.find((item) => item.id === id);
        if (!selected) return;

        setPengiriman('no_permintaan', selected.nomor_nemo);

        const rows = permintaan_items[String(id)] ?? [];
        setData(
            'items',
            rows.map((row) => {
                const b = barang.find((item) => item.kode_barang === row.kode_barang);

                return {
                    kode_barang_kontrak: b?.kode_barang_kontrak ?? row.kode_barang,
                    kode_barang: row.kode_barang,
                    nama_barang: row.nama_barang,
                    satuan: row.satuan,
                    harga_vendor: 0,
                    harga_kontrak: 0,
                    qty_permintaan: row.qty,
                    qty_kirim: row.qty,
                    stok: b?.stok ?? 0,
                    status_barang: b?.status_barang ?? '-',
                    keterangan: row.keterangan ?? '',
                };
            }),
        );
    };

    React.useEffect(() => {
        if (pengiriman.id) return;

        const selected = permintaan.find((item) => item.nomor_nemo === pengiriman.no_permintaan);

        if (selected) applyPermintaan(selected.id);
        // Item hanya diisi otomatis saat halaman pertama dibuka.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const addItem = () => {
        setData('items', [
            ...data.items,
            {
                kode_barang_kontrak: '',
                kode_barang: '',
                nama_barang: '',
                satuan: '',
                harga_vendor: 0,
                harga_kontrak: 0,
                qty_permintaan: 1,
                qty_kirim: 1,
                stok: 0,
                status_barang: '-',
                keterangan: '',
            },
        ]);
    };

    const removeItem = (index: number) => {
        setData(
            'items',
            data.items.filter((_, i) => i !== index),
        );
    };

    const updateItem = (index: number, field: keyof DetailItem, value: string | number) => {
        const items = [...data.items];
        items[index] = { ...items[index], [field]: value };
        setData('items', items);
    };

    const applyBarang = (index: number, id: number) => {
        const b = barang.find((x) => x.id === id);
        if (b) {
            const items = [...data.items];
            items[index] = {
                ...items[index],
                kode_barang: b.kode_barang,
                kode_barang_kontrak: b.kode_barang_kontrak ?? b.kode_barang,
                nama_barang: b.nama_barang,
                satuan: b.satuan,
                stok: b.stok,
                status_barang: b.status_barang,
            };
            setData('items', items);
        }
    };

    const kontrakLabel = (item: DetailItem) => {
        if (!item.kode_barang_kontrak) return '-';
        const kontrak =
            barang_pengadaan.find((b) => b.kode_barang === item.kode_barang_kontrak) ??
            barang_pengadaan.find((b) => b.nama_barang === item.nama_barang);

        return kontrak ? `${item.kode_barang_kontrak} - ${kontrak.nama_barang}` : item.kode_barang_kontrak;
    };

    const stokLevel = (stok: number) => {
        if (stok <= 0) return { label: 'Habis', className: 'bg-destructive/10 text-destructive' };
        if (stok < 10) return { label: 'Rendah', className: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' };
        if (stok < 50) return { label: 'Sedang', className: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400' };

        return { label: 'Aman', className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' };
    };

    const totalKirim = data.items.reduce((sum, item) => sum + (Number(item.qty_kirim) || 0), 0);

    const firstKontrak = data.items[0]?.kode_barang_kontrak ?? '';
    const kontrakPengadaan = barang_pengadaan.find((item) => item.kode_barang === firstKontrak);
    const kategoriNama = kategori.find((item) => item.id === kontrakPengadaan?.id_kategori)?.nama_kategori ?? '';
    const previewSjn = previewDocumentNumber(
        'SJN',
        data.pengiriman.no_sjn_sequence || next_no_sjn_sequence,
        data.pengiriman.tanggal,
        kategoriNama,
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        const over = data.items.find((item) => item.qty_kirim > item.qty_permintaan);

        if (over) {
            toast.error(`Qty kirim "${over.nama_barang}" melebihi qty permintaan (${over.qty_permintaan}).`);
            return;
        }

        if (pengiriman.id) {
            put(`/pengiriman/${pengiriman.id}`);
        } else {
            post('/pengiriman');
        }
    };

    return (
        <FormModal
            footer={
                <>
                    <Button type="submit" form="form-modal-form" disabled={processing}>
                        {processing ? 'Menyimpan...' : pengiriman.id ? 'Update' : 'Simpan'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => router.get('/pengiriman')}>
                        Batal
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={pengiriman.id ? 'Edit Pengiriman' : 'Tambah Pengiriman'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {pengiriman.id ? 'Edit Pengiriman' : 'Tambah Pengiriman'}
                    </h1>
                    <form id="form-modal-form" onSubmit={submit} className="space-y-6">
                        <div className="rounded-xl border bg-card shadow-sm p-6 space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Ambil Item dari Permintaan
                                    </label>
                                    <SearchableSelect
                                        options={permintaan.map((p) => ({
                                            value: String(p.id),
                                            label: p.nomor_nemo,
                                            keywords: p.nomor_nemo,
                                        }))}
                                        value=""
                                        onChange={(value) => value && applyPermintaan(Number(value))}
                                        placeholder="Cari nomor permintaan..."
                                        searchPlaceholder="Ketik nomor memo permintaan..."
                                        emptyText="Permintaan tidak ditemukan."
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Item dan qty akan terisi otomatis, lalu bisa disesuaikan.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        No. Permintaan *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.pengiriman.no_permintaan}
                                        onChange={(e) => setPengiriman('no_permintaan', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Tanggal *</label>
                                    <input
                                        type="date"
                                        value={data.pengiriman.tanggal}
                                        onChange={(e) => setPengiriman('tanggal', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Kirim *
                                    </label>
                                    <input
                                        type="date"
                                        value={data.pengiriman.tanggal_kirim}
                                        onChange={(e) => setPengiriman('tanggal_kirim', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Nomor Urut SJN
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={data.pengiriman.no_sjn_sequence}
                                        onChange={(e) => setPengiriman('no_sjn_sequence', e.target.value)}
                                        placeholder="Otomatis"
                                        className={inputClass}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Boleh diubah, tetapi nomor harus unik.
                                    </p>
                                    {errors['pengiriman.no_sjn_sequence'] && (
                                        <p className="mt-1 text-xs text-destructive">
                                            {errors['pengiriman.no_sjn_sequence']}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">No. SJN</label>
                                    <input
                                        type="text"
                                        value={previewSjn}
                                        readOnly
                                        className={`${inputClass} bg-muted font-medium text-foreground`}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Pratinjau otomatis. Nomor urut berikutnya: {next_no_sjn_sequence}.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-xl border bg-card shadow-sm p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                    <h2 className="text-lg font-semibold">Detail Pengiriman</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {data.items.length} baris · total qty kirim {totalKirim}
                                    </p>
                                </div>
                                <Button type="button" size="sm" onClick={addItem}>
                                    <Plus />
                                    Tambah Barang
                                </Button>
                            </div>

                            {data.items.length === 0 ? (
                                <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
                                    Belum ada barang. Klik "Tambah Barang" untuk mulai.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="min-w-64">
                                                    Barang Vendor / Barang Kontrak
                                                </TableHead>
                                                <TableHead className="min-w-20">Satuan</TableHead>
                                                <TableHead className="w-28">Qty Permintaan</TableHead>
                                                <TableHead className="w-20 text-right">Sisa</TableHead>
                                                <TableHead className="w-24 text-right">Stok Tersedia</TableHead>
                                                <TableHead className="w-24">Qty Kirim</TableHead>
                                                <TableHead className="w-28 text-right">Sisa Setelahnya</TableHead>
                                                <TableHead className="min-w-40">Keterangan</TableHead>
                                                <TableHead className="w-16 text-right">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {data.items.map((item, index) => (
                                                <TableRow key={index}>
                                                    <TableCell>
                                                        <SearchableSelect
                                                            options={barang.map((b) => ({
                                                                value: String(b.id),
                                                                label: `${b.kode_barang} - ${b.nama_barang}`,
                                                                keywords: b.nama_barang,
                                                            }))}
                                                            value={
                                                                barang.find((b) => b.kode_barang === item.kode_barang)
                                                                    ? String(
                                                                          barang.find(
                                                                              (b) => b.kode_barang === item.kode_barang,
                                                                          )?.id,
                                                                      )
                                                                    : ''
                                                            }
                                                            onChange={(value) => applyBarang(index, Number(value))}
                                                            placeholder="Cari barang vendor..."
                                                            searchPlaceholder="Ketik kode atau nama barang..."
                                                            emptyText="Barang tidak ditemukan."
                                                        />
                                                        <p className="mt-1 truncate text-[11px] leading-tight text-muted-foreground">
                                                            Kontrak: {kontrakLabel(item)}
                                                        </p>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] leading-tight text-muted-foreground">
                                                            <span
                                                                className={`inline-flex rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                                                                    item.status_barang === 'Utama'
                                                                        ? 'bg-primary/10 text-primary'
                                                                        : 'bg-muted text-muted-foreground'
                                                                }`}
                                                            >
                                                                {item.status_barang}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-sm text-muted-foreground">
                                                        {item.satuan || '-'}
                                                    </TableCell>
                                                    <TableCell className="text-right text-sm font-medium tabular-nums">
                                                        {item.qty_permintaan}
                                                    </TableCell>
                                                    <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                                                        {Math.max(item.qty_permintaan - item.qty_kirim, 0)}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <span
                                                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums ${stokLevel(item.stok).className}`}
                                                            title={`Level stok: ${stokLevel(item.stok).label}`}
                                                        >
                                                            {item.stok}
                                                            <span className="text-[10px] opacity-80">
                                                                {stokLevel(item.stok).label}
                                                            </span>
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={item.qty_permintaan}
                                                            value={item.qty_kirim}
                                                            onChange={(e) =>
                                                                updateItem(
                                                                    index,
                                                                    'qty_kirim',
                                                                    Math.min(
                                                                        Number(e.target.value),
                                                                        item.qty_permintaan,
                                                                    ),
                                                                )
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                                                        {item.stok - item.qty_kirim}
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="text"
                                                            value={item.keterangan}
                                                            onChange={(e) =>
                                                                updateItem(index, 'keterangan', e.target.value)
                                                            }
                                                            className={cellInputClass}
                                                        />
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            type="button"
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => removeItem(index)}
                                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                            title="Hapus baris"
                                                        >
                                                            <Trash2 />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            )}
                        </div>
                    </form>
                </div>
            </div>
        </FormModal>
    );
}
