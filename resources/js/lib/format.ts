import type {
    PaymentMethod,
    SaleStatus,
    StockMovementType,
} from '@/types/models';

const currency = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
});

const dateTime = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
});

const date = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

/** Format an integer amount of cents as BRL. */
export function money(cents: number | null | undefined): string {
    return currency.format((cents ?? 0) / 100);
}

/** Parse a user-typed BRL amount ("1.234,56", "12,5", "R$ 10") into cents. */
export function parseMoney(value: string): number {
    const digits = value.replace(/\D/g, '');

    return digits === '' ? 0 : parseInt(digits, 10);
}

export function formatDateTime(value: string | null | undefined): string {
    return value ? dateTime.format(new Date(value)) : '';
}

export function formatDate(value: string | null | undefined): string {
    return value ? date.format(new Date(value)) : '';
}

export function formatCpf(cpf: string | null | undefined): string {
    if (!cpf) {
        return '';
    }

    return cpf.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
}

export const paymentMethodLabels: Record<PaymentMethod, string> = {
    cash: 'Dinheiro',
    pix: 'Pix',
    credit: 'Cartão de crédito',
    debit: 'Cartão de débito',
};

export const saleStatusLabels: Record<SaleStatus, string> = {
    completed: 'Concluída',
    cancelled: 'Cancelada',
};

export const stockMovementLabels: Record<StockMovementType, string> = {
    entry: 'Entrada',
    sale: 'Venda',
    adjustment: 'Ajuste',
    return: 'Devolução',
    cancellation: 'Cancelamento',
};
