import { ShieldCheck } from 'lucide-react';

interface AppFooterProps {
    appName: string;
    appVersion: string;
    frameworkVersion: string;
    year: number;
}

export function AppFooter({ appName, appVersion, frameworkVersion, year }: AppFooterProps) {
    return (
        <footer className="border-t bg-card/60">
            <div className="mx-auto flex w-full max-w-[1500px] flex-col gap-3 px-4 py-4 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
                <div className="flex items-center gap-2.5">
                    <img
                        src="/images/kopinka-logo-square.png"
                        alt="Logo KOPINKA"
                        className="size-8 shrink-0 rounded-md object-cover shadow-sm"
                    />
                    <div className="space-y-0.5">
                        <p className="font-medium text-foreground">
                            {appName}
                            <span className="font-normal text-muted-foreground"> · Sistem Pengadaan ATK</span>
                        </p>
                        <p>© {year} Koperasi Jasa Pegawai Industri Kereta Api. Seluruh hak cipta dilindungi.</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 md:justify-end">
                    <span className="inline-flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full bg-success" />
                        Sistem berjalan normal
                    </span>
                    <span className="hidden items-center gap-1.5 sm:inline-flex">
                        <ShieldCheck className="size-3.5 text-primary" />
                        Akses terverifikasi
                    </span>
                    {frameworkVersion && <span>Laravel for Rust v{frameworkVersion}</span>}
                    <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 font-medium text-foreground">
                        Versi {appVersion}
                    </span>
                </div>
            </div>
        </footer>
    );
}
