export type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
};

export type Option = { value: string; label: string };

export type Category = {
    id: number;
    name: string;
    products_count?: number;
};

export type Product = {
    id: number;
    category_id: number | null;
    category?: Pick<Category, 'id' | 'name'> | null;
    name: string;
    sku: string;
    barcode: string | null;
    size: string | null;
    color: string | null;
    cost_price: number;
    sale_price: number;
    stock: number;
    min_stock: number;
    active: boolean;
};

export type PosProduct = Pick<
    Product,
    | 'id'
    | 'name'
    | 'sku'
    | 'barcode'
    | 'size'
    | 'color'
    | 'sale_price'
    | 'stock'
> & { exact?: boolean };

export type Customer = {
    id: number;
    name: string;
    cpf: string | null;
    phone: string | null;
    email: string | null;
    notes: string | null;
    sales_count?: number;
    created_at: string;
};

export type PaymentMethod = 'cash' | 'pix' | 'credit' | 'debit';
export type SaleStatus = 'completed' | 'cancelled';
export type StockMovementType =
    | 'entry'
    | 'sale'
    | 'adjustment'
    | 'return'
    | 'cancellation';

export type SaleItem = {
    id: number;
    product_id: number;
    product_name: string;
    unit_price: number;
    quantity: number;
    discount: number;
    total: number;
    returned_quantity: number;
};

export type SalePayment = {
    id: number;
    method: PaymentMethod;
    amount: number;
    received: number | null;
    change: number | null;
};

export type Sale = {
    id: number;
    number: string;
    customer_id: number | null;
    customer?: Pick<Customer, 'id' | 'name'> &
        Partial<Pick<Customer, 'cpf' | 'phone'>>;
    user?: { id: number; name: string };
    subtotal: number;
    discount: number;
    total: number;
    status: SaleStatus;
    cancelled_at: string | null;
    cancel_reason: string | null;
    created_at: string;
    items_count?: number;
    items?: SaleItem[];
    payments?: SalePayment[];
};

export type StockMovement = {
    id: number;
    product_id: number;
    product?: Pick<Product, 'id' | 'name' | 'sku'>;
    user?: { id: number; name: string } | null;
    type: StockMovementType;
    quantity: number;
    stock_after: number;
    reference_type: string | null;
    reference_id: number | null;
    notes: string | null;
    created_at: string;
};
