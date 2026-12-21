import { FormModal } from '@/components/layout/form-modal';
import React from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import { AlertTriangle, ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { formatRupiah } from '@/lib/utils';
import { defaultSyarat, parseSyarat } from '@/lib/syarat';
import { previewDocumentNumber } from '@/lib/nomor';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { SearchableSelect } from '@/components/ui/searchable-select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Permintaan {
    id: number;
    nomor_nemo: string;
}

interface Supplier {
    id: number;
    nama_supplier: string;
    nama_perusahaan?: string;
}

interface Barang {
    id: number;
    kode_barang: string;
    kode_barang_kontrak: string | null;
    nama_barang: string;
    satuan: string;
    stok: number;
    status_barang: string;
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
    satuan: string;
    id_kategori: number;
    harga_kontrak: number;
}

interface Kategori {
    id: number;
    nama_kategori: string;
}

interface DetailItem {
    id_barang_kontrak: string;
    id_barang: number;
    nama_barang: string;
    id_supplier: number;
    harga_kontrak: number;
    harga_vendor: number;
    qty_po: number;
    stok: number;
    status_barang: string;
    keterangan: string;
}

interface PembelianForm {
    id?: number;
    no_po: string;
    tanggal_po: string;
    id_permintaan: number;
    id_supplier: number;
    tanggal_kirim: string;
    skema_pembayaran: string;
    ppn: number;
    pakai_ppn: boolean;
    syarat_po: number | null;
    syarat_ketentuan?: string | null;
}

interface Props {
    pembelian: PembelianForm;
    permintaan: Permintaan[];
    supplier: Supplier[];
    barang: Barang[];
    barang_pengadaan: BarangPengadaan[];
    permintaan_items: Record<string, PermintaanItem[]>;
    kategori: Kategori[];
    next_no_po_sequence: number;
    harga_vendor_terakhir: Record<string, number>;
    detail?: {
        id_barang_kontrak: string;
        id_barang: number;
        nama_barang: string;
        id_supplier: number;
        harga_kontrak: number;
        harga_vendor: number;
        qty_po: number;
        keterangan: string | null;
    }[];
}

const inputClass =
    'h-9 w-full rounded-md border border-input bg-card px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const cellInputClass =
    'h-8 w-full min-w-24 rounded-md border border-input bg-card px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function Form({
    pembelian,
    permintaan,
    supplier,
    barang,
    barang_pengadaan,
    permintaan_items,
    kategori,
    next_no_po_sequence,
    harga_vendor_terakhir,
    detail,
}: Props) {
    const isEditing = Boolean(pembelian.id);
    const [multiVendor, setMultiVendor] = React.useState(false);
    const isMultiVendor = multiVendor && !isEditing;
    const [vendorModal, setVendorModal] = React.useState<{ kode: string; nama: string; hasUtama: boolean } | null>(
        null,
    );
    const [vendorForm, setVendorForm] = React.useState({
        nama_barang: '',
        satuan: '',
        stok: 0,
        status_barang: 'Utama',
        keterangan: '',
    });
    const [vendorProcessing, setVendorProcessing] = React.useState(false);
    const [vendorError, setVendorError] = React.useState<string | null>(null);
    const initialPoSequence = isEditing
        ? (/^PO-(\d+)/.exec(pembelian.no_po ?? '')?.[1] ?? String(next_no_po_sequence))
        : String(next_no_po_sequence);

    const pengadaanUntuk = (kode: string, nama = '') => {
        return (
            barang_pengadaan.find((item) => item.kode_barang === kode) ??
            barang_pengadaan.find((item) => item.nama_barang === nama)
        );
    };

    const kontrakUntuk = (kode: string, nama = '') => {
        const kontrak = pengadaanUntuk(kode, nama);

        return kontrak ? Number(kontrak.harga_kontrak) : 0;
    };

    const vendorUtamaUntuk = (kode: string) => {
        return barang.find((item) => item.kode_barang_kontrak === kode && item.status_barang === 'Utama');
    };

    const vendorUntukItem = (item: DetailItem) => {
        return barang.find((b) => b.id === item.id_barang) ?? vendorUtamaUntuk(item.id_barang_kontrak);
    };

    const vendorTerakhirUntuk = (kode: string) => Number(harga_vendor_terakhir[kode] ?? 0);

    const initialSyarat =
        parseSyarat(pembelian.syarat_ketentuan) ??
        defaultSyarat({
            tanggal_kirim: pembelian.tanggal_kirim,
            skema_pembayaran: pembelian.skema_pembayaran,
            ppn: pembelian.ppn,
            pakai_ppn: pembelian.pakai_ppn,
        });

    const { data, setData, post, put, processing, errors } = useForm({
        pembelian: {
            no_po: pembelian.no_po ?? '',
            no_po_sequence: initialPoSequence,
            tanggal_po: pembelian.tanggal_po ?? '',
            id_permintaan: pembelian.id_permintaan ?? 0,
            id_supplier: pembelian.id_supplier ?? 0,
            tanggal_kirim: pembelian.tanggal_kirim ?? '',
            skema_pembayaran: pembelian.skema_pembayaran ?? 'Tunai',
            ppn: pembelian.ppn ?? 0,
            pakai_ppn: pembelian.pakai_ppn ?? false,
            syarat_po: pembelian.syarat_po ?? null,
            syarat_ketentuan: initialSyarat,
        },
        items: (detail ?? []).map((d) => {
            const pengadaan = pengadaanUntuk(d.id_barang_kontrak, d.nama_barang);
            const vendor = barang.find((b) => b.id === d.id_barang) ?? vendorUtamaUntuk(d.id_barang_kontrak);

            return {
                id_barang_kontrak: d.id_barang_kontrak ?? '',
                id_barang: vendor?.id ?? d.id_barang ?? 0,
                nama_barang: vendor?.nama_barang ?? d.nama_barang ?? '',
                id_supplier: d.id_supplier ?? 0,
                harga_kontrak: pengadaan ? Number(pengadaan.harga_kontrak) : (d.harga_kontrak ?? 0),
                harga_vendor: d.harga_vendor ?? 0,
                qty_po: d.qty_po ?? 0,
                stok: vendor?.stok ?? 0,
                status_barang: vendor?.status_barang ?? '-',
                keterangan: d.keterangan ?? '',
            };
        }) as DetailItem[],
    });

    const setPembelian = (field: keyof typeof data.pembelian, value: string | number | boolean | null | string[]) => {
        setData('pembelian', { ...data.pembelian, [field]: value });
    };

    const addSyarat = () => {
        setPembelian('syarat_ketentuan', [...data.pembelian.syarat_ketentuan, '']);
    };

    const updateSyarat = (index: number, value: string) => {
        const terms = [...data.pembelian.syarat_ketentuan];
        terms[index] = value;
        setPembelian('syarat_ketentuan', terms);
    };

    const removeSyarat = (index: number) => {
        setPembelian(
            'syarat_ketentuan',
            data.pembelian.syarat_ketentuan.filter((_, i) => i !== index),
        );
    };

    const moveSyarat = (index: number, delta: number) => {
        const target = index + delta;
        const terms = [...data.pembelian.syarat_ketentuan];

        if (target < 0 || target >= terms.length) return;

        [terms[index], terms[target]] = [terms[target], terms[index]];
        setPembelian('syarat_ketentuan', terms);
    };

    const resetSyarat = () => {
        setPembelian(
            'syarat_ketentuan',
            defaultSyarat({
                tanggal_kirim: data.pembelian.tanggal_kirim,
                skema_pembayaran: data.pembelian.skema_pembayaran,
                ppn: data.pembelian.ppn,
                pakai_ppn: data.pembelian.pakai_ppn,
            }),
        );
    };

    const setSupplier = (id: number) => {
        setPembelian('id_supplier', id);
        if (!isMultiVendor) {
            setData(
                'items',
                data.items.map((item) => ({ ...item, id_supplier: id })),
            );
        }
    };

    const toggleMode = (multi: boolean) => {
        setMultiVendor(multi);
        if (!multi) {
            const defaultSupplier = data.pembelian.id_supplier;
            setData(
                'items',
                data.items.map((item) => ({ ...item, id_supplier: defaultSupplier })),
            );
        }
    };

    const applyPermintaan = (id: number) => {
        const rows = permintaan_items[String(id)] ?? [];

        setPembelian('id_permintaan', id);
        setData(
            'items',
            rows.map((row) => {
                const pengadaan = pengadaanUntuk(row.kode_barang, row.nama_barang);
                const kode = pengadaan?.kode_barang ?? row.kode_barang;
                const vendor = vendorUtamaUntuk(kode);

                return {
                    id_barang_kontrak: kode,
                    id_barang: vendor?.id ?? 0,
                    nama_barang: vendor?.nama_barang ?? row.nama_barang,
                    id_supplier: data.pembelian.id_supplier || 0,
                    harga_kontrak: pengadaan ? Number(pengadaan.harga_kontrak) : kontrakUntuk(kode, row.nama_barang),
                    harga_vendor: vendorTerakhirUntuk(kode),
                    qty_po: row.qty,
                    stok: vendor?.stok ?? 0,
                    status_barang: vendor?.status_barang ?? '-',
                    keterangan: row.keterangan ?? '',
                };
            }),
        );

        const tanpaVendor = rows.filter((row) => {
            const pengadaan = pengadaanUntuk(row.kode_barang, row.nama_barang);
            const kode = pengadaan?.kode_barang ?? row.kode_barang;
            return !vendorUtamaUntuk(kode);
        });

        if (tanpaVendor.length > 0) {
            toast.warning(
                `Belum ada barang vendor Utama untuk ${tanpaVendor.length} barang pengadaan. Tambahkan melalui tombol pada baris terkait.`,
            );
        }
    };

    const vendorIds = Array.from(new Set(data.items.map((item) => item.id_supplier).filter((id) => id > 0)));

    const addItem = () => {
        setData('items', [
            ...data.items,
            {
                id_barang_kontrak: '',
                id_barang: 0,
                nama_barang: '',
                id_supplier: data.pembelian.id_supplier ?? 0,
                harga_kontrak: 0,
                harga_vendor: 0,
                qty_po: 1,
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

    const applyPengadaan = (index: number, kode: string) => {
        const pengadaan = barang_pengadaan.find((item) => item.kode_barang === kode);
        const vendor = vendorUtamaUntuk(kode);
        const items = [...data.items];
        items[index] = {
            ...items[index],
            id_barang_kontrak: kode,
            id_barang: vendor?.id ?? 0,
            nama_barang: vendor?.nama_barang ?? pengadaan?.nama_barang ?? '',
            harga_kontrak: pengadaan ? Number(pengadaan.harga_kontrak) : 0,
            harga_vendor: vendorTerakhirUntuk(kode),
            stok: vendor?.stok ?? 0,
            status_barang: vendor?.status_barang ?? '-',
        };
        setData('items', items);
    };

    const bukaTambahVendor = (kode: string) => {
        const pengadaan = barang_pengadaan.find((item) => item.kode_barang === kode);
        const hasUtama = Boolean(vendorUtamaUntuk(kode));
        setVendorForm({
            nama_barang: pengadaan?.nama_barang ?? '',
            satuan: pengadaan?.satuan ?? '',
            stok: 0,
            status_barang: hasUtama ? 'Alternatif' : 'Utama',
            keterangan: '',
        });
        setVendorError(null);
        setVendorModal({ kode, nama: pengadaan?.nama_barang ?? kode, hasUtama });
    };

    const simpanVendor = (e: React.FormEvent) => {
        e.preventDefault();
        if (!vendorModal) return;

        const statusBarang = vendorForm.status_barang;
        setVendorError(null);
        router.post(
            '/barang-vendor/cepat',
            {
                kode_barang_kontrak: vendorModal.kode,
                nama_barang: vendorForm.nama_barang,
                satuan: vendorForm.satuan,
                stok: Number(vendorForm.stok) || 0,
                status_barang: statusBarang,
                keterangan: vendorForm.keterangan.trim() || null,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setVendorProcessing(true),
                onFinish: () => setVendorProcessing(false),
                onSuccess: (page) => {
                    const daftarBarang = (page.props.barang as Barang[] | undefined) ?? [];
                    const vendor = daftarBarang
                        .filter(
                            (item) =>
                                item.kode_barang_kontrak === vendorModal.kode && item.status_barang === statusBarang,
                        )
                        .sort((a, b) => b.id - a.id)[0];

                    if (vendor && statusBarang === 'Utama') {
                        setData(
                            'items',
                            data.items.map((item) =>
                                item.id_barang_kontrak === vendorModal.kode
                                    ? {
                                          ...item,
                                          id_barang: vendor.id,
                                          nama_barang: vendor.nama_barang,
                                          stok: vendor.stok,
                                          status_barang: vendor.status_barang,
                                      }
                                    : item,
                            ),
                        );
                    }

                    setVendorModal(null);
                    toast.success(`Barang vendor ${statusBarang.toLowerCase()} berhasil ditambahkan.`);
                },
                onError: (errors) => {
                    setVendorError(Object.values(errors)[0] ?? 'Gagal menambahkan barang vendor.');
                },
            },
        );
    };

    const subtotal = data.items.reduce(
        (sum, item) => sum + (Number(item.harga_vendor) || 0) * (Number(item.qty_po) || 0),
        0,
    );
    const ppnNominal = data.pembelian.pakai_ppn ? Math.round((subtotal * (Number(data.pembelian.ppn) || 0)) / 100) : 0;
    const totalQty = data.items.reduce((sum, item) => sum + (Number(item.qty_po) || 0), 0);

    const firstKontrak = data.items[0]?.id_barang_kontrak ?? '';
    const kontrakPengadaan = barang_pengadaan.find((item) => item.kode_barang === firstKontrak);
    const kategoriNama = kategori.find((item) => item.id === kontrakPengadaan?.id_kategori)?.nama_kategori ?? '';
    const previewPo = previewDocumentNumber(
        'PO',
        data.pembelian.no_po_sequence || next_no_po_sequence,
        data.pembelian.tanggal_po,
        kategoriNama,
    );

    const submit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!data.pembelian.id_permintaan) {
            toast.error('Pilih permintaan terlebih dahulu.');
            return;
        }

        if (!isMultiVendor && !data.pembelian.id_supplier) {
            toast.error('Pilih supplier terlebih dahulu.');
            return;
        }

        if (data.items.length === 0) {
            toast.error('Tambahkan minimal satu item pembelian.');
            return;
        }

        const belumAdaPengadaan = data.items.find((item) => !item.id_barang_kontrak);
        if (belumAdaPengadaan) {
            toast.error('Pilih barang pengadaan untuk setiap item pembelian.');
            return;
        }

        const tanpaVendor = data.items.find((item) => !vendorUntukItem(item));
        if (tanpaVendor) {
            toast.error(
                `Barang vendor Utama untuk "${tanpaVendor.id_barang_kontrak}" belum ada. Tambahkan melalui tombol pada baris tersebut.`,
            );
            return;
        }

        if (isMultiVendor && data.items.some((item) => !item.id_supplier)) {
            toast.error('Pilih vendor untuk setiap item pada mode multi vendor.');
            return;
        }

        if (pembelian.id) {
            put(`/pembelian/${pembelian.id}`);
        } else {
            post('/pembelian');
        }
    };

    return (
        <FormModal
            footer={
                <>
                    <Button type="submit" form="form-modal-form" disabled={processing}>
                        {processing ? 'Menyimpan...' : pembelian.id ? 'Update' : 'Simpan'}
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => router.get('/pembelian')}>
                        Batal
                    </Button>
                </>
            }
        >
            <div className="space-y-6">
                <Head title={pembelian.id ? 'Edit Pembelian' : 'Tambah Pembelian'} />
                <div className="space-y-6">
                    <h1 className="text-2xl font-semibold tracking-tight mb-6">
                        {pembelian.id ? 'Edit Pembelian' : 'Tambah Pembelian'}
                    </h1>
                    <form id="form-modal-form" onSubmit={submit} className="space-y-6">
                        <div className="rounded-xl border bg-card shadow-sm p-6 space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Nomor Urut PO
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={data.pembelian.no_po_sequence}
                                        onChange={(e) => setPembelian('no_po_sequence', e.target.value)}
                                        placeholder="Otomatis"
                                        className={inputClass}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Boleh diubah, tetapi nomor harus unik.
                                    </p>
                                    {errors['pembelian.no_po_sequence'] && (
                                        <p className="mt-1 text-xs text-destructive">
                                            {errors['pembelian.no_po_sequence']}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">No. PO</label>
                                    <input
                                        type="text"
                                        value={previewPo}
                                        readOnly
                                        className={`${inputClass} bg-muted font-medium text-foreground`}
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Pratinjau otomatis. Nomor urut berikutnya: {next_no_po_sequence}.
                                    </p>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal PO *
                                    </label>
                                    <input
                                        type="date"
                                        value={data.pembelian.tanggal_po}
                                        onChange={(e) => setPembelian('tanggal_po', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Permintaan *
                                    </label>
                                    <SearchableSelect
                                        options={permintaan.map((p) => ({
                                            value: String(p.id),
                                            label: p.nomor_nemo,
                                            keywords: p.nomor_nemo,
                                        }))}
                                        value={data.pembelian.id_permintaan ? String(data.pembelian.id_permintaan) : ''}
                                        onChange={(value) => value && applyPermintaan(Number(value))}
                                        placeholder="Cari nomor permintaan..."
                                        searchPlaceholder="Ketik nomor memo permintaan..."
                                        emptyText="Permintaan tidak ditemukan."
                                        className="h-9"
                                    />
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Item akan terisi otomatis dari permintaan yang dipilih.
                                    </p>
                                </div>
                                {!isMultiVendor && (
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1">
                                            Supplier *
                                        </label>
                                        <SearchableSelect
                                            options={supplier.map((s) => ({
                                                value: String(s.id),
                                                label: s.nama_supplier,
                                                keywords: `${s.nama_supplier} ${s.nama_perusahaan}`,
                                            }))}
                                            value={data.pembelian.id_supplier ? String(data.pembelian.id_supplier) : ''}
                                            onChange={(value) => value && setSupplier(Number(value))}
                                            placeholder="Cari supplier..."
                                            searchPlaceholder="Ketik nama supplier..."
                                            emptyText="Supplier tidak ditemukan."
                                            className="h-9"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-4 py-3">
                                <div>
                                    <p className="text-sm font-medium text-foreground">Penentuan Vendor</p>
                                    <p className="text-xs text-muted-foreground">
                                        {isMultiVendor
                                            ? `Multi vendor aktif · ${vendorIds.length} vendor terdeteksi, akan dibuat ${vendorIds.length || 1} PO terpisah.`
                                            : 'Satu vendor untuk seluruh item pada PO ini.'}
                                    </p>
                                </div>
                                <div className="inline-flex rounded-md border bg-card p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => toggleMode(false)}
                                        className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                                            !isMultiVendor
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        1 Vendor
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => toggleMode(true)}
                                        disabled={isEditing}
                                        title={isEditing ? 'Mode multi vendor hanya untuk pembelian baru.' : undefined}
                                        className={`rounded px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                                            isMultiVendor
                                                ? 'bg-primary text-primary-foreground'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Multi Vendor
                                    </button>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Tanggal Kirim
                                    </label>
                                    <input
                                        type="date"
                                        value={data.pembelian.tanggal_kirim}
                                        onChange={(e) => setPembelian('tanggal_kirim', e.target.value)}
                                        className={inputClass}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">
                                        Skema Pembayaran *
                                    </label>
                                    <input
                                        type="text"
                                        value={data.pembelian.skema_pembayaran}
                                        onChange={(e) => setPembelian('skema_pembayaran', e.target.value)}
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">PPN (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={data.pembelian.ppn}
                                        onChange={(e) => setPembelian('ppn', Number(e.target.value))}
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    id="pakai_ppn"
                                    checked={data.pembelian.pakai_ppn}
                                    onChange={(e) => setPembelian('pakai_ppn', e.target.checked)}
                                    className="rounded"
                                />
                                <label htmlFor="pakai_ppn" className="text-sm font-medium text-foreground">
                                    Gunakan PPN
                                </label>
                            </div>
                        </div>

                        <div className="rounded-xl border bg-card shadow-sm p-6">
                            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                                <div>
                                    <h2 className="text-lg font-semibold">Detail Pembelian</h2>
                                    <p className="text-sm text-muted-foreground">
                                        {data.items.length} baris · total qty {totalQty}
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
                                                <TableHead className="min-w-64">Barang Pengadaan</TableHead>
                                                <TableHead className="min-w-24 text-right">Stok Tersedia</TableHead>
                                                <TableHead className="min-w-44">Barang Vendor</TableHead>
                                                <TableHead className="min-w-28">Status Barang</TableHead>
                                                <TableHead className="min-w-32 text-right">Harga Kontrak</TableHead>
                                                <TableHead className="min-w-32 text-right">Harga Vendor</TableHead>
                                                <TableHead className="w-24">Qty PO *</TableHead>
                                                <TableHead className="min-w-40">Keterangan</TableHead>
                                                <TableHead className="w-16 text-right">Aksi</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {data.items.map((item, index) => (
                                                <TableRow key={index}>
                                                    <TableCell>
                                                        <SearchableSelect
                                                            options={barang_pengadaan.map((b) => ({
                                                                value: b.kode_barang,
                                                                label: `${b.kode_barang} - ${b.nama_barang}`,
                                                                keywords: `${b.nama_barang} ${b.satuan}`,
                                                            }))}
                                                            value={item.id_barang_kontrak}
                                                            onChange={(value) => applyPengadaan(index, value)}
                                                            placeholder="Cari barang pengadaan..."
                                                            searchPlaceholder="Ketik kode atau nama barang..."
                                                            emptyText="Barang pengadaan tidak ditemukan."
                                                        />
                                                        {item.id_barang_kontrak && !vendorUntukItem(item) && (
                                                            <div className="mt-1.5 flex items-start gap-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] leading-tight text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                                                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                                                                <div className="space-y-1">
                                                                    <p>
                                                                        Belum ada barang vendor Utama untuk barang ini.
                                                                    </p>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            bukaTambahVendor(item.id_barang_kontrak)
                                                                        }
                                                                        className="font-medium underline underline-offset-2 hover:text-amber-950 dark:hover:text-amber-200"
                                                                    >
                                                                        Tambah barang vendor Utama
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                        <p className="mt-1 truncate text-[11px] leading-tight text-muted-foreground">
                                                            Vendor: {vendorUntukItem(item)?.kode_barang ?? '-'}
                                                            {vendorUntukItem(item)
                                                                ? ` - ${vendorUntukItem(item)?.nama_barang}`
                                                                : ''}
                                                        </p>
                                                        {item.id_barang_kontrak && (
                                                            <button
                                                                type="button"
                                                                onClick={() => bukaTambahVendor(item.id_barang_kontrak)}
                                                                className="mt-1 text-[11px] font-medium text-primary underline-offset-2 hover:underline"
                                                            >
                                                                {vendorUtamaUntuk(item.id_barang_kontrak)
                                                                    ? 'Tambah vendor Alternatif / Varian'
                                                                    : 'Tambah barang vendor'}
                                                            </button>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                                                        {item.stok}
                                                    </TableCell>
                                                    <TableCell>
                                                        <SearchableSelect
                                                            options={supplier.map((s) => ({
                                                                value: String(s.id),
                                                                label: s.nama_supplier,
                                                                keywords: `${s.nama_supplier} ${s.nama_perusahaan}`,
                                                            }))}
                                                            value={item.id_supplier ? String(item.id_supplier) : ''}
                                                            onChange={(value) =>
                                                                value && updateItem(index, 'id_supplier', Number(value))
                                                            }
                                                            placeholder="Cari vendor..."
                                                            searchPlaceholder="Ketik nama vendor..."
                                                            emptyText="Vendor tidak ditemukan."
                                                            disabled={!isMultiVendor}
                                                            className="min-w-40"
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <span
                                                            className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                                                                item.status_barang === 'Utama'
                                                                    ? 'bg-primary/10 text-primary'
                                                                    : 'bg-muted text-muted-foreground'
                                                            }`}
                                                        >
                                                            {item.status_barang}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-right text-sm font-medium tabular-nums">
                                                        {formatRupiah(item.harga_kontrak)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            value={item.harga_vendor}
                                                            onChange={(e) =>
                                                                updateItem(
                                                                    index,
                                                                    'harga_vendor',
                                                                    Number(e.target.value),
                                                                )
                                                            }
                                                            className={`${cellInputClass} text-right tabular-nums`}
                                                            required
                                                        />
                                                    </TableCell>
                                                    <TableCell>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            value={item.qty_po}
                                                            onChange={(e) =>
                                                                updateItem(index, 'qty_po', Number(e.target.value))
                                                            }
                                                            className={cellInputClass}
                                                            required
                                                        />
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

                            {data.items.length > 0 && (
                                <div className="mt-4 flex flex-wrap items-center justify-end gap-x-8 gap-y-2 border-t pt-4 text-sm">
                                    <div>
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span className="ml-2 font-medium tabular-nums">{formatRupiah(subtotal)}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">PPN ({data.pembelian.ppn}%)</span>
                                        <span className="ml-2 font-medium tabular-nums">
                                            {formatRupiah(ppnNominal)}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Total</span>
                                        <span className="ml-2 text-base font-semibold tabular-nums">
                                            {formatRupiah(subtotal + ppnNominal)}
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="rounded-xl border bg-card shadow-sm p-6">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-semibold">Syarat dan Ketentuan</h2>
                                    <p className="text-sm text-muted-foreground">
                                        Daftar ini dicetak pada surat PO. Tambah, ubah, atau hapus butir sesuai
                                        kebutuhan.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button type="button" size="sm" variant="outline" onClick={resetSyarat}>
                                        Template Default
                                    </Button>
                                    <Button type="button" size="sm" onClick={addSyarat}>
                                        <Plus />
                                        Tambah Syarat
                                    </Button>
                                </div>
                            </div>

                            {data.pembelian.syarat_ketentuan.length === 0 ? (
                                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                                    Belum ada syarat. Klik "Tambah Syarat" atau "Template Default".
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {data.pembelian.syarat_ketentuan.map((term, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <span className="w-6 shrink-0 text-right text-sm text-muted-foreground">
                                                {index + 1}.
                                            </span>
                                            <input
                                                type="text"
                                                value={term}
                                                onChange={(e) => updateSyarat(index, e.target.value)}
                                                placeholder="Tulis butir syarat dan ketentuan..."
                                                className={inputClass}
                                            />
                                            <div className="flex shrink-0 items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => moveSyarat(index, -1)}
                                                    disabled={index === 0}
                                                    title="Naikkan urutan"
                                                >
                                                    <ArrowUp />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => moveSyarat(index, 1)}
                                                    disabled={index === data.pembelian.syarat_ketentuan.length - 1}
                                                    title="Turunkan urutan"
                                                >
                                                    <ArrowDown />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => removeSyarat(index)}
                                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                    title="Hapus syarat"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </form>
                </div>
            </div>

            <Dialog
                open={Boolean(vendorModal)}
                onOpenChange={(open) => !open && !vendorProcessing && setVendorModal(null)}
            >
                <DialogContent className="sm:max-w-lg">
                    <form onSubmit={simpanVendor}>
                        <DialogHeader>
                            <DialogTitle>
                                {vendorModal?.hasUtama
                                    ? 'Tambah Barang Vendor Alternatif / Varian'
                                    : 'Tambah Barang Vendor Utama'}
                            </DialogTitle>
                            <DialogDescription>
                                Barang pengadaan{' '}
                                <span className="font-medium text-foreground">
                                    {vendorModal?.kode} - {vendorModal?.nama}
                                </span>{' '}
                                {vendorModal?.hasUtama
                                    ? 'sudah memiliki barang vendor Utama. Tambahkan vendor Alternatif atau Varian sesuai kebutuhan.'
                                    : 'belum memiliki barang vendor Utama. Lengkapi data vendor berikut.'}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-foreground">
                                    Nama Barang Vendor *
                                </label>
                                <input
                                    type="text"
                                    value={vendorForm.nama_barang}
                                    onChange={(e) =>
                                        setVendorForm((current) => ({ ...current, nama_barang: e.target.value }))
                                    }
                                    className={inputClass}
                                    required
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-foreground">Satuan *</label>
                                    <input
                                        type="text"
                                        value={vendorForm.satuan}
                                        onChange={(e) =>
                                            setVendorForm((current) => ({ ...current, satuan: e.target.value }))
                                        }
                                        className={inputClass}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-foreground">Stok Awal</label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={vendorForm.stok}
                                        onChange={(e) =>
                                            setVendorForm((current) => ({
                                                ...current,
                                                stok: Number(e.target.value),
                                            }))
                                        }
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-foreground">Status *</label>
                                <select
                                    value={vendorForm.status_barang}
                                    onChange={(e) =>
                                        setVendorForm((current) => ({ ...current, status_barang: e.target.value }))
                                    }
                                    className={inputClass}
                                    required
                                >
                                    {!vendorModal?.hasUtama && <option value="Utama">Utama</option>}
                                    <option value="Alternatif">Alternatif</option>
                                    <option value="Varian">Varian</option>
                                </select>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Pembelian memakai vendor Utama secara otomatis. Alternatif atau Varian dapat
                                    ditambahkan meskipun vendor Utama sudah ada.
                                </p>
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-foreground">Keterangan</label>
                                <input
                                    type="text"
                                    value={vendorForm.keterangan}
                                    onChange={(e) =>
                                        setVendorForm((current) => ({ ...current, keterangan: e.target.value }))
                                    }
                                    className={inputClass}
                                />
                            </div>
                            {vendorError && <p className="text-sm text-destructive">{vendorError}</p>}
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setVendorModal(null)}
                                disabled={vendorProcessing}
                            >
                                Batal
                            </Button>
                            <Button type="submit" disabled={vendorProcessing}>
                                {vendorProcessing ? 'Menyimpan...' : 'Simpan Vendor'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </FormModal>
    );
}
