import { Head, Link } from '@inertiajs/react';
import { Pencil, SlidersHorizontal } from 'lucide-react';

import { SETTING_GROUP_META, SETTING_GROUP_ORDER, settingMeta, type SettingMeta } from '@/lib/settings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Setting {
    id: number;
    key: string;
    value: string;
}

interface Props {
    settings: Setting[];
}

interface GroupedSetting {
    setting: Setting;
    meta: SettingMeta;
}

export default function Index({ settings }: Props) {
    const grouped = settings.reduce<Record<string, GroupedSetting[]>>((groups, setting) => {
        const meta = settingMeta(setting.key);
        (groups[meta.group] ??= []).push({ setting, meta });

        return groups;
    }, {});

    const groupOrder = SETTING_GROUP_ORDER.filter((label) => (grouped[label]?.length ?? 0) > 0);

    return (
        <div className="space-y-6">
            <Head title="Pengaturan" />
            <div>
                <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Kelola identitas instansi, kontak, dan data dokumen yang dipakai di seluruh aplikasi.
                </p>
            </div>

            {settings.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                        Belum ada pengaturan.
                    </CardContent>
                </Card>
            ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {groupOrder.map((label) => {
                        const items = grouped[label] ?? [];
                        const meta = SETTING_GROUP_META[label] ?? {
                            icon: SlidersHorizontal,
                            description: 'Pengaturan tambahan.',
                        };
                        const Icon = meta.icon;

                        return (
                            <Card key={label}>
                                <CardHeader className="flex-row items-center gap-3 space-y-0">
                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <Icon className="size-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <CardTitle className="text-base">{label}</CardTitle>
                                        <CardDescription>{meta.description}</CardDescription>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    {items.map(({ setting, meta: itemMeta }) => (
                                        <div
                                            key={setting.id}
                                            className="flex items-start justify-between gap-3 rounded-lg border bg-muted/20 p-3"
                                        >
                                            <div className="min-w-0 space-y-0.5">
                                                <p className="text-sm font-medium">{itemMeta.label}</p>
                                                <p className="text-xs text-muted-foreground">{itemMeta.description}</p>
                                                <p className="break-words pt-0.5 text-sm">
                                                    {setting.value ? (
                                                        setting.value
                                                    ) : (
                                                        <span className="italic text-muted-foreground">
                                                            Belum diisi
                                                        </span>
                                                    )}
                                                </p>
                                            </div>
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 shrink-0"
                                                title="Edit"
                                            >
                                                <Link href={`/settings/${setting.id}/edit`} aria-label="Edit">
                                                    <Pencil />
                                                </Link>
                                            </Button>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
