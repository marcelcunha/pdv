import { Link } from '@inertiajs/react';
import { cn } from '@/lib/utils';
import type { Paginated } from '@/types';

function label(raw: string): string {
    if (raw.includes('Previous') || raw.includes('&laquo;')) {
        return '‹ Anterior';
    }

    if (raw.includes('Next') || raw.includes('&raquo;')) {
        return 'Próxima ›';
    }

    return raw;
}

export function Pagination({ data }: { data: Paginated<unknown> }) {
    if (data.last_page <= 1) {
        return data.total > 0 ? (
            <p className="text-sm text-muted-foreground">
                {data.total} registro(s)
            </p>
        ) : null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
                {data.from}–{data.to} de {data.total}
            </p>
            <nav className="flex flex-wrap gap-1">
                {data.links.map((link, i) =>
                    link.url ? (
                        <Link
                            key={i}
                            href={link.url}
                            preserveScroll
                            className={cn(
                                'rounded-md border px-3 py-1 text-sm hover:bg-accent',
                                link.active &&
                                    'border-primary bg-primary text-primary-foreground hover:bg-primary/90',
                            )}
                        >
                            {label(link.label)}
                        </Link>
                    ) : (
                        <span
                            key={i}
                            className="rounded-md border px-3 py-1 text-sm text-muted-foreground opacity-50"
                        >
                            {label(link.label)}
                        </span>
                    ),
                )}
            </nav>
        </div>
    );
}
