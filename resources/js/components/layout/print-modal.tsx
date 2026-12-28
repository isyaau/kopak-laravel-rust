import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Printer, X } from 'lucide-react';

interface PrintModalProps {
    title: string;
    description?: string;
    /** Konten surat: hanya akan tampil pada modal. Bagian `.surat-sheet` otomatis di-print. */
    children: ReactNode;
    /** Set `false` bila surat menyusun header/logo sendiri (mis. Surat Jalan). */
    showHeader?: boolean;
    onOpenChange?: (open: boolean) => void;
}

/**
 * Modal khusus cetak surat:
 * - Menampilkan pratinjau kertas A4 (`.surat-sheet`).
 * - Tombol "Cetak / Simpan PDF" memanggil `window.print()`.
 * - CSS `@media print` (di `resources/css/app.css`) memastikan hanya
 *   `.surat-sheet` yang tercetak dengan header logo + footer resmi KOPINKA.
 */
export function PrintModal({ title, description, showHeader = true, children, onOpenChange }: PrintModalProps) {
    const close = () => onOpenChange?.(false);

    return (
        <Dialog modal={false} open onOpenChange={(open) => !open && close()}>
            <DialogContent
                className="surat-modal form-modal max-h-[94vh] w-[calc(100vw-1rem)] max-w-[1100px] gap-0 p-0"
                onInteractOutside={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
                onEscapeKeyDown={(event) => event.preventDefault()}
            >
                <DialogHeader className="border-b px-5 py-4 pr-12 text-left">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {description ?? 'Surat siap dicetak atau disimpan sebagai PDF.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="form-modal-body max-h-[calc(94vh-10rem)] overflow-y-auto bg-muted/40 px-5 py-4">
                    <div className="surat-actions">
                        <Button onClick={() => window.print()}>
                            <Printer />
                            Cetak / Simpan PDF
                        </Button>
                    </div>

                    <div className={`surat-sheet${showHeader ? '' : ' surat-sheet--plain'}`}>
                        <div className="surat-preview">
                            {showHeader && <SuratHeader />}
                            {children}
                            <SuratFooter />
                        </div>

                        <div className="surat-print">
                            {/* Header & footer fixed menempel di tepi kertas tiap halaman. */}
                            {showHeader && (
                                <div className="surat-print-header">
                                    <SuratHeader />
                                </div>
                            )}

                            {/* Tabel cetak: thead/tfoot berisi spacer yang diulang tiap halaman
                                agar konten tidak menabrak header/footer. */}
                            <table className="surat-print-frame">
                                <thead>
                                    <tr>
                                        <td>
                                            <div
                                                className={
                                                    showHeader
                                                        ? 'surat-print-head-space'
                                                        : 'surat-print-head-plain-space'
                                                }
                                            />
                                        </td>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td className="surat-print-body">{children}</td>
                                    </tr>
                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td>
                                            <div className="surat-print-foot-space" />
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>

                            <div className="surat-print-footer">
                                <SuratFooter />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t bg-card px-5 py-3 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={close}>
                        <X />
                        Tutup
                    </Button>
                    <Button type="button" onClick={() => window.print()}>
                        <Printer />
                        Cetak / Simpan PDF
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** Modal cetak massal: beberapa kertas surat sekaligus (satu surat per halaman). */
export function PrintSheetsModal({
    title,
    description,
    sheets,
    onOpenChange,
}: {
    title: string;
    description?: string;
    sheets: ReactNode[];
    onOpenChange?: (open: boolean) => void;
}) {
    const close = () => onOpenChange?.(false);

    return (
        <Dialog modal={false} open onOpenChange={(open) => !open && close()}>
            <DialogContent
                className="surat-modal form-modal max-h-[94vh] w-[calc(100vw-1rem)] max-w-[1100px] gap-0 p-0"
                onInteractOutside={(event) => event.preventDefault()}
                onPointerDownOutside={(event) => event.preventDefault()}
                onEscapeKeyDown={(event) => event.preventDefault()}
            >
                <DialogHeader className="border-b px-5 py-4 pr-12 text-left">
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {description ?? 'Semua surat akan dicetak, satu surat per halaman.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="form-modal-body max-h-[calc(94vh-10rem)] overflow-y-auto bg-muted/40 px-5 py-4">
                    <div className="surat-actions">
                        <Button onClick={() => window.print()} disabled={sheets.length === 0}>
                            <Printer />
                            Cetak Semua ({sheets.length})
                        </Button>
                    </div>

                    <div className="surat-bulk-sheets">
                        {/* Satu set header/footer fixed dipakai bersama untuk semua halaman cetak. */}
                        <div className="surat-bulk-print-chrome">
                            <div className="surat-print-header">
                                <SuratHeader />
                            </div>
                            <div className="surat-print-footer">
                                <SuratFooter />
                            </div>
                        </div>

                        {sheets.map((sheet, index) => (
                            <div key={index} className="surat-sheet surat-sheet--bulk">
                                <div className="surat-preview">
                                    <SuratHeader />
                                    {sheet}
                                    <SuratFooter />
                                </div>

                                <div className="surat-print">
                                    <table className="surat-print-frame">
                                        <thead>
                                            <tr>
                                                <td>
                                                    <div className="surat-print-head-space" />
                                                </td>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td className="surat-print-body">{sheet}</td>
                                            </tr>
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <td>
                                                    <div className="surat-print-foot-space" />
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t bg-card px-5 py-3 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" onClick={close}>
                        <X />
                        Tutup
                    </Button>
                    <Button type="button" onClick={() => window.print()} disabled={sheets.length === 0}>
                        <Printer />
                        Cetak Semua ({sheets.length})
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** Header surat resmi: logo KOPINKA di pojok kanan atas.
 *  Menggunakan logo horizontal (`kopinka-logo.png`). */
export function SuratHeader() {
    return (
        <div className="surat-header">
            <img src="/images/kopinka-logo.png" alt="Logo KOPINKA" />
        </div>
    );
}

/** Footer resmi surat KOPINKA:
 *  - 4 baris teks (bold, alamat, email biru, telp/WA) rata kiri.
 *  - Pita abu-abu muda full-width (#BDBDBD) menutupi latar baris ke-4.
 *  - Pita merah tua (#B30000) di kanan (35–40% lebar halaman)
 *    dengan ujung kiri memotong diagonal 45° ke kiri bawah.
 *  Footer ini dirender otomatis oleh `PrintModal` di bawah konten surat. */
export function SuratFooter() {
    return (
        <div className="surat-footer">
            <div className="surat-footer-text">
                <div className="l1">KOPERASI JASA PEGAWAI INDUSTRI KERETA API</div>
                <div className="l2">
                    <span className="lbl">Alamat</span> : Jl. Diponegoro No. 2A Kota Madiun
                </div>
                <div className="l3">
                    <span className="lbl">Email</span> :{' '}
                    <a href="mailto:kopinkamadiun@gmail.com">kopinkamadiun@gmail.com</a>
                </div>
                <div className="l4">
                    <span className="lbl">Telp</span> : (0351) 469698, wa : +62 8113615004
                </div>
            </div>

            {/* Pita merah tua: lebar 38%, posisi di atas pita abu-abu.
                Ujung kiri dipotong diagonal 45° (clip-path). */}
            <div className="surat-footer-ribbon-red" aria-hidden="true" />

            {/* Pita abu-abu muda: full-width, di posisi paling bawah. */}
            <div className="surat-footer-ribbon-gray" aria-hidden="true" />
        </div>
    );
}

/** Wrapper metadata surat: No. Dokumen, Tanggal, dan field lain. */
export function SuratMeta({ items }: { items: Array<{ label: string; value: string }> }) {
    return (
        <div className="surat-meta">
            {items.map((item) => (
                <span key={item.label}>
                    <strong>{item.label}:</strong> {item.value}
                </span>
            ))}
        </div>
    );
}

/** Footer tanda tangan (2 blok). */
export function SuratSignature({
    left = 'Penerima Barang',
    right = 'Pihak Koperasi',
    place,
    date,
}: {
    left?: string;
    right?: string;
    place: string;
    date: string;
}) {
    return (
        <div className="surat-sign">
            <div className="block">
                <div>
                    {place}, {date}
                </div>
                <div className="line">{left}</div>
            </div>
            <div className="block">
                <div className="line">{right}</div>
                <div className="mt-1 text-[10px] text-[#555]">(stempel &amp; tanda tangan)</div>
            </div>
        </div>
    );
}

/** Konten surat apa pun — akan dirender di antara header & footer. */
export function SuratContent({ children }: { children: ReactNode }) {
    return <div className="surat-content">{children}</div>;
}
