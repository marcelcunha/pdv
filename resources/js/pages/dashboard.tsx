import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ShoppingCart } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/page-header';
import { SaleStatusBadge } from '@/components/sale-status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { formatDateTime, money, paymentMethodLabels } from '@/lib/format';
import { dashboard } from '@/routes';
import pos from '@/routes/pos';
import products from '@/routes/products';
import sales from '@/routes/sales';
import type { PaymentMethod, Product, Sale } from '@/types';

type Stats = {
    today_total: number;
    today_count: number;
    month_total: number;
    month_count: number;
    month_average: number;
    month_returns: number;
};

function Stat({
    label,
    value,
    hint,
}: {
    label: string;
    value: string;
    hint?: string;
}) {
    return (
        <Card className="gap-2">
            <CardHeader>
                <CardDescription>{label}</CardDescription>
                <CardTitle className="text-2xl tabular-nums">{value}</CardTitle>
            </CardHeader>
            {hint && (
                <CardContent className="text-xs text-muted-foreground">
                    {hint}
                </CardContent>
            )}
        </Card>
    );
}

export default function Dashboard({
    stats,
    paymentsByMethod,
    lowStock,
    recentSales,
}: {
    stats: Stats;
    paymentsByMethod: Partial<Record<PaymentMethod, number>>;
    lowStock: Pick<Product, 'id' | 'name' | 'sku' | 'stock' | 'min_stock'>[];
    recentSales: Sale[];
}) {
    const paymentTotal = Object.values(paymentsByMethod).reduce(
        (a, b) => a + (b ?? 0),
        0,
    );

    return (
        <>
            <Head title="Dashboard" />
            <PageContainer>
                <PageHeader
                    title="Visão geral"
                    actions={
                        <Button asChild>
                            <Link href={pos.index()}>
                                <ShoppingCart /> Abrir PDV
                            </Link>
                        </Button>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Stat
                        label="Vendas hoje"
                        value={money(stats.today_total)}
                        hint={`${stats.today_count} venda(s)`}
                    />
                    <Stat
                        label="Vendas no mês"
                        value={money(stats.month_total)}
                        hint={`${stats.month_count} venda(s)`}
                    />
                    <Stat
                        label="Ticket médio (mês)"
                        value={money(stats.month_average)}
                    />
                    <Stat
                        label="Devoluções (mês)"
                        value={money(stats.month_returns)}
                        hint="Itens devolvidos de vendas do mês"
                    />
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">
                                Formas de pagamento (mês)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {(
                                Object.keys(
                                    paymentMethodLabels,
                                ) as PaymentMethod[]
                            ).map((method) => {
                                const value = paymentsByMethod[method] ?? 0;
                                const pct =
                                    paymentTotal > 0
                                        ? (value / paymentTotal) * 100
                                        : 0;

                                return (
                                    <div key={method} className="space-y-1">
                                        <div className="flex justify-between text-sm">
                                            <span>
                                                {paymentMethodLabels[method]}
                                            </span>
                                            <span className="tabular-nums">
                                                {money(value)}
                                            </span>
                                        </div>
                                        <div className="h-2 overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-primary"
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <AlertTriangle className="size-4 text-amber-500" />
                                Estoque baixo
                            </CardTitle>
                            <Link
                                href={products.index({
                                    query: { low_stock: 1 },
                                })}
                                className="text-xs text-muted-foreground hover:underline"
                            >
                                ver todos
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {lowStock.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Nenhum produto abaixo do mínimo.
                                </p>
                            ) : (
                                <ul className="space-y-2">
                                    {lowStock.map((p) => (
                                        <li
                                            key={p.id}
                                            className="flex items-center justify-between gap-2 text-sm"
                                        >
                                            <span className="truncate">
                                                {p.name}
                                            </span>
                                            <Badge
                                                variant={
                                                    p.stock <= 0
                                                        ? 'destructive'
                                                        : 'secondary'
                                                }
                                                className="tabular-nums"
                                            >
                                                {p.stock} / mín. {p.min_stock}
                                            </Badge>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-base">
                                Últimas vendas
                            </CardTitle>
                            <Link
                                href={sales.index()}
                                className="text-xs text-muted-foreground hover:underline"
                            >
                                ver todas
                            </Link>
                        </CardHeader>
                        <CardContent>
                            {recentSales.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                    Nenhuma venda ainda.
                                </p>
                            ) : (
                                <ul className="space-y-2">
                                    {recentSales.map((sale) => (
                                        <li key={sale.id}>
                                            <Link
                                                href={sales.show(sale.id)}
                                                className="flex items-center justify-between gap-2 rounded-md text-sm hover:bg-accent"
                                            >
                                                <span>
                                                    <span className="font-mono">
                                                        #{sale.number}
                                                    </span>{' '}
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatDateTime(
                                                            sale.created_at,
                                                        )}
                                                    </span>
                                                    <span className="block text-xs text-muted-foreground">
                                                        {sale.customer?.name ??
                                                            'Consumidor'}
                                                    </span>
                                                </span>
                                                <span className="flex items-center gap-2">
                                                    {sale.status ===
                                                        'cancelled' && (
                                                        <SaleStatusBadge
                                                            status={sale.status}
                                                        />
                                                    )}
                                                    <span className="tabular-nums">
                                                        {money(sale.total)}
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </PageContainer>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
