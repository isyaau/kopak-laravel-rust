import { router } from '@inertiajs/react';
import { CheckCircle2, Download, FileSpreadsheet, HelpCircle, Loader2, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

export interface ImportGuideColumn {
    name: string;
    required: boolean;
    description: string;
    example: string;
}

export interface ImportGuide {
    title: string;
    description: string;
    columns?: ImportGuideColumn[];
    tips?: string[];
}

interface ExcelActionsProps {
    baseUrl: string;
    guide?: ImportGuide;
}

const defaultGuide: ImportGuide = {
    title: 'Panduan Import Excel',
    description: 'Unduh template, isi datanya, lalu unggah kembali file yang sama.',
    tips: [
        'Klik “Template Import” untuk mengunduh file contoh.',
        'Isi data mulai baris ke-2. Jangan mengubah atau mengganti nama kolom header.',
        'Simpan file dalam format .xlsx, lalu klik “Import Excel”.',
    ],
};

function GuideBody({ guide }: { guide: ImportGuide }) {
    return (
        <div className="space-y-4">
            <ol className="space-y-1.5 text-sm text-muted-foreground">
                <li>1. Klik “Template Import” untuk mengunduh template.</li>
                <li>2. Isi data mulai baris ke-2 tanpa mengubah nama kolom.</li>
                <li>3. Simpan sebagai .xlsx, lalu klik “Import Excel”.</li>
            </ol>

            {guide.columns && guide.columns.length > 0 && (
                <div className="space-y-2">
                    <p className="text-sm font-semibold">Cara mengisi tiap kolom</p>
                    <div className="overflow-hidden rounded-lg border">
                        {guide.columns.map((column) => (
                            <div
                                key={column.name}
                                className="grid gap-1 border-b p-2.5 last:border-0 sm:grid-cols-[11rem_1fr]"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{column.name}</span>
                                    <span
                                        className={
                                            column.required
                                                ? 'rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive'
                                                : 'rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground'
                                        }
                                    >
                                        {column.required ? 'Wajib' : 'Opsional'}
                                    </span>
                                </div>
                                <div className="space-y-0.5">
                                    <p className="text-sm text-muted-foreground">{column.description}</p>
                                    <p className="text-xs text-muted-foreground">
                                        Contoh: <span className="font-mono text-foreground">{column.example}</span>
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {guide.tips && guide.tips.length > 0 && (
                <div className="space-y-1.5">
                    <p className="text-sm font-semibold">Catatan penting</p>
                    <ul className="space-y-1">
                        {guide.tips.map((tip) => (
                            <li key={tip} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                                <span>{tip}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export function ExcelActions({ baseUrl, guide = defaultGuide }: ExcelActionsProps) {
    const input = useRef<HTMLInputElement>(null);
    const [importing, setImporting] = useState(false);

    const download = (path: string) => {
        window.location.href = `${baseUrl}/${path}`;
    };

    const upload = (file: File) => {
        setImporting(true);

        router.post(
            `${baseUrl}/import`,
            { file },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => {
                    setImporting(false);

                    if (input.current) input.current.value = '';
                },
            },
        );
    };

    return (
        <TooltipProvider delayDuration={150}>
            <div className="flex flex-wrap items-center gap-2">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button type="button" variant="outline" size="sm" onClick={() => download('export')}>
                            <Download />
                            Export Excel
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Unduh seluruh data yang tampil ke file Excel.</TooltipContent>
                </Tooltip>

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button type="button" variant="outline" size="sm" onClick={() => download('template')}>
                            <FileSpreadsheet />
                            Template Import
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">
                        Unduh template kosong sesuai kolom yang dibutuhkan. Buka “Panduan” untuk cara mengisinya.
                    </TooltipContent>
                </Tooltip>

                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={importing}
                            onClick={() => input.current?.click()}
                        >
                            {importing ? <Loader2 className="animate-spin" /> : <Upload />}
                            {importing ? 'Mengimpor...' : 'Import Excel'}
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent side="bottom">Unggah file .xlsx yang sudah diisi sesuai template.</TooltipContent>
                </Tooltip>

                <Dialog>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <DialogTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="gap-1.5 text-muted-foreground"
                                >
                                    <HelpCircle />
                                    Panduan
                                </Button>
                            </DialogTrigger>
                        </TooltipTrigger>
                        <TooltipContent side="bottom">Lihat panduan cara mengisi template import.</TooltipContent>
                    </Tooltip>
                    <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{guide.title}</DialogTitle>
                            <DialogDescription>{guide.description}</DialogDescription>
                        </DialogHeader>
                        <GuideBody guide={guide} />
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => download('template')}>
                                <Download />
                                Unduh Template
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <input
                    ref={input}
                    type="file"
                    accept=".xlsx"
                    className="hidden"
                    onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) upload(file);
                    }}
                />
            </div>
        </TooltipProvider>
    );
}
