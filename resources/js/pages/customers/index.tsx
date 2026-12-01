import { Head, Link, router } from '@inertiajs/react';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Pagination } from '@/components/pagination';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatCpf } from '@/lib/format';
import customersRoutes from '@/routes/customers';
import type { Customer, Paginated } from '@/types';

export default function CustomersIndex({
    customers,
    filters,
}: {
    customers: Paginated<Customer>;
    filters: { search?: string };
}) {
    const [search, setSearch] = useState(filters.search ?? '');

    return (
        <>
            <Head title="Clientes" />
            <PageContainer>
                <PageHeader
                    title="Clientes"
                    actions={
                        <Button asChild>
                            <Link href={customersRoutes.create()}>
                                <Plus /> Novo cliente
                            </Link>
                        </Button>
                    }
                />

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        router.get(
                            customersRoutes.index().url,
                            search ? { search } : {},
                            { preserveState: true, replace: true },
                        );
                    }}
                >
                    <Input
                        className="max-w-md"
                        placeholder="Buscar por nome, CPF ou telefone (Enter)"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </form>

                <Card className="py-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="pl-4">Nome</TableHead>
                                <TableHead>CPF</TableHead>
                                <TableHead>Telefone</TableHead>
                                <TableHead className="pr-4 text-right">
                                    Compras
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {customers.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="py-8 text-center text-muted-foreground"
                                    >
                                        Nenhum cliente encontrado.
                                    </TableCell>
                                </TableRow>
                            )}
                            {customers.data.map((customer) => (
                                <TableRow key={customer.id}>
                                    <TableCell className="pl-4 font-medium">
                                        <Link
                                            href={customersRoutes.show(
                                                customer.id,
                                            )}
                                            className="hover:underline"
                                        >
                                            {customer.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="tabular-nums">
                                        {formatCpf(customer.cpf) || '—'}
                                    </TableCell>
                                    <TableCell>
                                        {customer.phone ?? '—'}
                                    </TableCell>
                                    <TableCell className="pr-4 text-right tabular-nums">
                                        {customer.sales_count ?? 0}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </Card>

                <Pagination data={customers} />
            </PageContainer>
        </>
    );
}

CustomersIndex.layout = {
    breadcrumbs: [{ title: 'Clientes', href: customersRoutes.index() }],
};
