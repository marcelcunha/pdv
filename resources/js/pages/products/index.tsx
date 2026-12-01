import { Head, Link, router } from '@inertiajs/react';
import { History, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { StockMovementDialog } from '@/components/stock-movement-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { money } from '@/lib/format';
import productsRoutes from '@/routes/products';
import stock from '@/routes/stock';
import type { Category, Paginated, Product } from '@/types';

type Filters = {
    search?: string;
    category_id?: string;
    low_stock?: string;
};

export default function ProductsIndex({
    products,
    categories,
    filters,
}: {
    products: Paginated<Product>;
    categories: Pick<Category, 'id' | 'name'>[];
    filters: Filters;
}) {
    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilters = (next: Filters) => {
        const query = { ...filters, ...next };

        router.get(
            productsRoutes.index().url,
            Object.fromEntries(
                Object.entries(query).filter(([, v]) => v !== '' && v != null),
            ),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return (
        <>
            <Head title="Produtos" />
            <PageContainer>
                <PageHeader
                    title="Produtos"
                    description="Cadastro de peças e controle de estoque."
                    actions={
                        <Button asChild>
                            <Link href={productsRoutes.create()}>
                                <Plus /> Novo produto
                            </Link>
                        </Button>
                    }
                />

                <div className="flex flex-wrap items-center gap-3">
                    <form
                        className="min-w-64 flex-1"
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters({ search });
                        }}
                    >
                        <Input
                            placeholder="Buscar por nome, SKU ou código de barras"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onBlur={() =>
                                search !== (filters.search ?? '') &&
                                applyFilters({ search })
                            }
                        />
                    </form>
                    <NativeSelect
                        className="w-48"
                        value={filters.category_id ?? ''}
                        onChange={(e) =>
                            applyFilters({ category_id: e.target.value })
                        }
                    >
                        <option value="">Todas as categorias</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </NativeSelect>
                    <Label className="flex items-center gap-2">
                        <Checkbox
                            checked={filters.low_stock === '1'}
                            onCheckedChange={(checked) =>
                                applyFilters({ low_stock: checked ? '1' : '' })
                            }
                        />
                        Estoque baixo
                    </Label>
                </div>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Produto</TableHead>
                                <TableHead>SKU</TableHead>
                                <TableHead>Categoria</TableHead>
                                <TableHead className="text-right">
                                    Preço
                                </TableHead>
                                <TableHead className="text-right">
                                    Estoque
                                </TableHead>
                                <TableHead className="w-40" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {products.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhum produto encontrado.
                                    </TableCell>
                                </TableRow>
                            )}
                            {products.data.map((product) => (
                                <TableRow key={product.id}>
                                    <TableCell className="pl-4">
                                        <div className="flex items-center gap-2 font-medium">
                                            {product.name}
                                            {!product.active && (
                                                <Badge variant="outline">
                                                    Inativo
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {[product.size, product.color]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">
                                        {product.sku}
                                    </TableCell>
                                    <TableCell>
                                        {product.category?.name ?? '—'}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums">
                                        {money(product.sale_price)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Badge
                                            variant={
                                                product.stock <=
                                                product.min_stock
                                                    ? 'destructive'
                                                    : 'secondary'
                                            }
                                            className="tabular-nums"
                                        >
                                            {product.stock}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <StockMovementDialog
                                            product={product}
                                        />
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            title="Histórico de estoque"
                                            asChild
                                        >
                                            <Link
                                                href={stock.index({
                                                    query: {
                                                        product_id: product.id,
                                                    },
                                                })}
                                            >
                                                <History />
                                            </Link>
                                        </Button>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            title="Editar"
                                            asChild
                                        >
                                            <Link
                                                href={productsRoutes.edit(
                                                    product.id,
                                                )}
                                            >
                                                <Pencil />
                                            </Link>
                                        </Button>
                                        <ConfirmDialog
                                            title={`Excluir "${product.name}"?`}
                                            description="O produto deixa de aparecer no PDV. O histórico de vendas é mantido."
                                            confirmLabel="Excluir"
                                            onConfirm={() =>
                                                router.delete(
                                                    productsRoutes.destroy(
                                                        product.id,
                                                    ),
                                                    { preserveScroll: true },
                                                )
                                            }
                                            trigger={
                                                <Button
                                                    size="icon"
                                                    variant="ghost"
                                                    title="Excluir"
                                                >
                                                    <Trash2 />
                                                </Button>
                                            }
                                        />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>

                <Pagination data={products} />
            </PageContainer>
        </>
    );
}

ProductsIndex.layout = {
    breadcrumbs: [{ title: 'Produtos', href: productsRoutes.index() }],
};
