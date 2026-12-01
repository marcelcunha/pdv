import { Head, Link, router } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { SaleStatusBadge } from '@/components/sale-status-badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatCpf, formatDateTime, money } from '@/lib/format';
import customersRoutes from '@/routes/customers';
import salesRoutes from '@/routes/sales';
import type { Customer, Paginated, Sale } from '@/types';

export default function CustomerShow({
    customer,
    sales,
    stats,
}: {
    customer: Customer;
    sales: Paginated<Sale>;
    stats: { total_spent: number; sales_count: number };
}) {
    return (
        <>
            <Head title={customer.name} />
            <PageContainer>
                <PageHeader
                    title={customer.name}
                    description={[
                        formatCpf(customer.cpf),
                        customer.phone,
                        customer.email,
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link href={customersRoutes.edit(customer.id)}>
                                    <Pencil /> Editar
                                </Link>
                            </Button>
                            <ConfirmDialog
                                title={`Excluir ${customer.name}?`}
                                description="O histórico de compras é mantido nas vendas."
                                confirmLabel="Excluir"
                                onConfirm={() =>
                                    router.delete(
                                        customersRoutes.destroy(customer.id),
                                    )
                                }
                                trigger={
                                    <Button variant="ghost" size="icon">
                                        <Trash2 />
                                    </Button>
                                }
                            />
                        </>
                    }
                />

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardDescription>Total comprado</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {money(stats.total_spent)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardDescription>Compras</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {stats.sales_count}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    {customer.notes && (
                        <Card>
                            <CardHeader>
                                <CardDescription>Observações</CardDescription>
                            </CardHeader>
                            <CardContent className="text-sm whitespace-pre-line">
                                {customer.notes}
                            </CardContent>
                        </Card>
                    )}
                </div>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Venda</TableHead>
                                <TableHead>Data</TableHead>
                                <TableHead>Itens</TableHead>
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
                                        colSpan={5}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhuma compra registrada.
                                    </TableCell>
                                </TableRow>
                            )}
                            {sales.data.map((sale) => (
                                <TableRow key={sale.id}>
                                    <TableCell className="pl-4">
                                        <Link
                                            href={salesRoutes.show(sale.id)}
                                            className="font-mono hover:underline"
                                        >
                                            #{sale.number}
                                        </Link>
                                    </TableCell>
                                    <TableCell>
                                        {formatDateTime(sale.created_at)}
                                    </TableCell>
                                    <TableCell>{sale.items_count}</TableCell>
                                    <TableCell>
                                        <SaleStatusBadge status={sale.status} />
                                    </TableCell>
                                    <TableCell className="pr-4 text-right tabular-nums">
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

CustomerShow.layout = {
    breadcrumbs: [{ title: 'Clientes', href: customersRoutes.index() }],
};
