import { Head, Link, router } from '@inertiajs/react';
import { ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SaleStatusBadge } from '@/components/sale-status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDateTime, money, paymentMethodLabels } from '@/lib/format';
import pos from '@/routes/pos';
import salesRoutes from '@/routes/sales';
import type { Paginated, Sale } from '@/types';

type Filters = { status?: string; from?: string; to?: string; search?: string };

export default function SalesIndex({
    sales,
    filters,
}: {
    sales: Paginated<Sale>;
    filters: Filters;
}) {
    const [search, setSearch] = useState(filters.search ?? '');

    const apply = (next: Filters) => {
        const query = Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(([, v]) => !!v),
        );
        router.get(salesRoutes.index().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title="Vendas" />
            <PageContainer>
                <PageHeader
                    title="Vendas"
                    actions={
                        <Button asChild>
                            <Link href={pos.index()}>
                                <ShoppingCart /> Nova venda
                            </Link>
                        </Button>
                    }
                />

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        className="min-w-56 flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply({ search });
                        }}
                    >
                        <Input
                            placeholder="Nº da venda ou cliente (Enter)"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </form>
                    <Input
                        type="date"
                        className="w-40"
                        value={filters.from ?? ''}
                        onChange={(e) => apply({ from: e.target.value })}
                        aria-label="De"
                    />
                    <Input
                        type="date"
                        className="w-40"
                        value={filters.to ?? ''}
                        onChange={(e) => apply({ to: e.target.value })}
                        aria-label="Até"
                    />
                    <NativeSelect
                        className="w-40"
                        value={filters.status ?? ''}
                        onChange={(e) => apply({ status: e.target.value })}
                    >
                        <option value="">Todos os status</option>
                        <option value="completed">Concluídas</option>
                        <option value="cancelled">Canceladas</option>
                    </NativeSelect>
                </div>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Venda</TableHead>
                                <TableHead>Data</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Itens</TableHead>
                                <TableHead>Pagamento</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="pr-4 text-right">
                                    Total
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {sales.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhuma venda encontrada.
                                    </TableCell>
                                </TableRow>
                            )}
                            {sales.data.map((sale) => (
                                <TableRow
                                    key={sale.id}
                                    className="cursor-pointer"
                                    onClick={() =>
                                        router.visit(salesRoutes.show(sale.id))
                                    }
                                >
                                    <TableCell className="pl-4 font-mono">
                                        #{sale.number}
                                    </TableCell>
                                    <TableCell>
                                        {formatDateTime(sale.created_at)}
                                    </TableCell>
                                    <TableCell>
                                        {sale.customer?.name ?? (
                                            <span className="text-muted-foreground">
                                                Consumidor
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>{sale.items_count}</TableCell>
                                    <TableCell className="text-xs">
                                        {[
                                            ...new Set(
                                                sale.payments?.map(
                                                    (p) =>
                                                        paymentMethodLabels[
                                                            p.method
                                                        ],
                                                ),
                                            ),
                                        ].join(' + ') || '—'}
                                    </TableCell>
                                    <TableCell>
                                        <SaleStatusBadge status={sale.status} />
                                    </TableCell>
                                    <TableCell className="pr-4 text-right font-medium tabular-nums">
                                        {money(sale.total)}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>
                <Pagination data={sales} />
            </PageContainer>
        </>
    );
}

SalesIndex.layout = {
    breadcrumbs: [{ title: 'Vendas', href: salesRoutes.index() }],
};
