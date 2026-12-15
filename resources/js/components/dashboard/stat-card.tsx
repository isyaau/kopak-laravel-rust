import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
    title: string;
    value: string;
    hint: string;
    trend?: number;
    icon: LucideIcon;
    tone?: 'primary' | 'success' | 'warning' | 'destructive';
}

const toneClasses = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/15 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
};

export function StatCard({ title, value, hint, trend, icon: Icon, tone = 'primary' }: StatCardProps) {
    return (
        <Card>
            <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-muted-foreground">{title}</p>
                        <p className="text-2xl font-semibold tabular-nums tracking-tight">{value}</p>
                    </div>
                    <div className={cn('flex size-10 items-center justify-center rounded-xl', toneClasses[tone])}>
                        <Icon className="size-5" />
                    </div>
                </div>
                <div className="mt-4 flex items-center gap-2 text-xs">
                    {typeof trend === 'number' && (
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium',
                                trend >= 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
                            )}
                        >
                            {trend >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                            {Math.abs(trend)}%
                        </span>
                    )}
                    <span className="text-muted-foreground">{hint}</span>
                </div>
            </CardContent>
        </Card>
    );
}
