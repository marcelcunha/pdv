import { Form, Head, Link } from '@inertiajs/react';
import CustomerController from '@/actions/App/Http/Controllers/CustomerController';
import { CustomerFields } from '@/components/customer-fields';
import { PageContainer, PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import customersRoutes from '@/routes/customers';
import type { Customer } from '@/types';

export default function CustomerForm({
    customer,
}: {
    customer: Customer | null;
}) {
    const formProps = customer
        ? CustomerController.update.form(customer.id)
        : CustomerController.store.form();

    return (
        <>
            <Head title={customer ? 'Editar cliente' : 'Novo cliente'} />
            <PageContainer>
                <PageHeader
                    title={customer ? 'Editar cliente' : 'Novo cliente'}
                />
                <Card className="max-w-2xl">
                    <CardContent>
                        <Form {...formProps} className="grid gap-6">
                            {({ processing, errors }) => (
                                <>
                                    <CustomerFields
                                        customer={customer}
                                        errors={errors}
                                    />
                                    <div className="flex gap-2">
                                        <Button disabled={processing}>
                                            Salvar
                                        </Button>
                                        <Button variant="ghost" asChild>
                                            <Link
                                                href={
                                                    customer
                                                        ? customersRoutes.show(
                                                              customer.id,
                                                          )
                                                        : customersRoutes.index()
                                                }
                                            >
                                                Cancelar
                                            </Link>
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>
            </PageContainer>
        </>
    );
}

CustomerForm.layout = {
    breadcrumbs: [
        { title: 'Clientes', href: customersRoutes.index() },
        { title: 'Cadastro', href: customersRoutes.create() },
    ],
};
