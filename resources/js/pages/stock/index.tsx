import { Head, Link, router } from '@inertiajs/react';
import { X } from 'lucide-react';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StockMovementDialog } from '@/components/stock-movement-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDateTime, stockMovementLabels } from '@/lib/format';
import { cn } from '@/lib/utils';
import sales from '@/routes/sales';
import stock from '@/routes/stock';
import type {
    Paginated,
    Product,
    StockMovement,
    StockMovementType,
} from '@/types';

export default function StockIndex({
    movements,
    filters,
    filterProduct,
}: {
    movements: Paginated<StockMovement>;
    filters: { product_id?: string; type?: string };
    filterProduct: Pick<Product, 'id' | 'name' | 'sku' | 'stock'> | null;
}) {
    const apply = (next: Record<string, string | undefined>) => {
        const query = Object.fromEntries(
            Object.entries({ ...filters, ...next }).filter(([, v]) => !!v),
        );
        router.get(stock.index().url, query, {
            preserveState: true,
            replace: true,
        });
    };

    return (
        <>
            <Head title="Estoque" />
            <PageContainer>
                <PageHeader
                    title={
                        filterProduct
                            ? `Estoque — ${filterProduct.name}`
                            : 'Movimentações de estoque'
                    }
                    description={
                        filterProduct
                            ? `SKU ${filterProduct.sku} · estoque atual: ${filterProduct.stock}`
                            : 'Entradas, vendas, ajustes, devoluções e cancelamentos.'
                    }
                    actions={
                        filterProduct && (
                            <StockMovementDialog
                                product={filterProduct}
                                trigger={<Button>Movimentar estoque</Button>}
                            />
                        )
                    }
                />

                <div className="flex flex-wrap items-center gap-3">
                    <NativeSelect
                        className="w-48"
                        value={filters.type ?? ''}
                        onChange={(e) => apply({ type: e.target.value })}
                    >
                        <option value="">Todos os tipos</option>
                        {Object.entries(stockMovementLabels).map(
                            ([value, label]) => (
                                <option key={value} value={value}>
                                    {label}
                                </option>
                            ),
                        )}
                    </NativeSelect>
                    {filterProduct && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => apply({ product_id: undefined })}
                        >
                            {filterProduct.name} <X />
                        </Button>
                    )}
                </div>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Data</TableHead>
                                <TableHead>Produto</TableHead>
                                <TableHead>Tipo</TableHead>
                                <TableHead className="text-right">
                                    Qtd.
                                </TableHead>
                                <TableHead className="text-right">
                                    Saldo
                                </TableHead>
                                <TableHead>Origem / obs.</TableHead>
                                <TableHead className="pr-4">Usuário</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {movements.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhuma movimentação.
                                    </TableCell>
                                </TableRow>
                            )}
                            {movements.data.map((m) => (
                                <TableRow key={m.id}>
                                    <TableCell className="pl-4">
                                        {formatDateTime(m.created_at)}
                                    </TableCell>
                                    <TableCell>
                                        <Link
                                            href={stock.index({
                                                query: {
                                                    product_id: m.product_id,
                                                },
                                            })}
                                            className="hover:underline"
                                        >
                                            {m.product?.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline">
                                            {
                                                stockMovementLabels[
                                                    m.type as StockMovementType
                                                ]
                                            }
                                        </Badge>
                                    </TableCell>
                                    <TableCell
                                        className={cn(
                                            'text-right font-medium tabular-nums',
                                            m.quantity > 0
                                                ? 'text-emerald-600 dark:text-emerald-400'
                                                : 'text-red-600 dark:text-red-400',
                                        )}
                                    >
                                        {m.quantity > 0 ? '+' : ''}
                                        {m.quantity}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {m.stock_after}
                                    </TableCell>
                                    <TableCell className="max-w-64 truncate">
                                        {m.reference_type === 'sale' &&
                                            m.reference_id && (
                                                <Link
                                                    href={sales.show(
                                                        m.reference_id,
                                                    )}
                                                    className="mr-2 font-mono hover:underline"
                                                >
                                                    Venda #
                                                    {String(
                                                        m.reference_id,
                                                    ).padStart(6, '0')}
                                                </Link>
                                            )}
                                        <span className="text-muted-foreground">
                                            {m.notes}
                                        </span>
                                    </TableCell>
                                    <TableCell className="pr-4">
                                        {m.user?.name ?? '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>
                <Pagination data={movements} />
            </PageContainer>
        </>
    );
}

StockIndex.layout = {
    breadcrumbs: [{ title: 'Estoque', href: stock.index() }],
};
