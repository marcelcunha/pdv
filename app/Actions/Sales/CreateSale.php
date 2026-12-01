<?php

namespace App\Actions\Sales;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\PaymentMethod;
use App\Enums\SaleStatus;
use App\Enums\StockMovementType;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateSale
{
    public function __construct(private RecordStockMovement $recordStockMovement) {}

    /**
     * Prices are always taken from the database, never from the client.
     *
     * @param  array{
     *     customer_id?: int|null,
     *     discount?: int|null,
     *     items: list<array{product_id: int, quantity: int, discount?: int|null}>,
     *     payments?: list<array{method: string, amount: int, received?: int|null}>,
     * }  $data
     *
     * @throws ValidationException
     */
    public function handle(User $user, array $data): Sale
    {
        return DB::transaction(function () use ($user, $data) {
            $products = Product::query()
                ->whereIn('id', array_column($data['items'], 'product_id'))
                ->where('active', true)
                ->get()
                ->keyBy('id');

            $items = [];
            $subtotal = 0;

            foreach ($data['items'] as $index => $line) {
                $product = $products->get($line['product_id']);

                if ($product === null) {
                    throw ValidationException::withMessages([
                        "items.{$index}.product_id" => 'Produto indisponível para venda.',
                    ]);
                }

                $gross = $product->sale_price * $line['quantity'];
                $discount = (int) ($line['discount'] ?? 0);

                if ($discount > $gross) {
                    throw ValidationException::withMessages([
                        "items.{$index}.discount" => "O desconto de \"{$product->name}\" é maior que o valor do item.",
                    ]);
                }

                $items[] = [
                    'product' => $product,
                    'index' => $index,
                    'attributes' => [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'unit_price' => $product->sale_price,
                        'quantity' => $line['quantity'],
                        'discount' => $discount,
                        'total' => $gross - $discount,
                    ],
                ];

                $subtotal += $gross - $discount;
            }

            $saleDiscount = (int) ($data['discount'] ?? 0);

            if ($saleDiscount > $subtotal) {
                throw ValidationException::withMessages([
                    'discount' => 'O desconto da venda é maior que o subtotal.',
                ]);
            }

            $total = $subtotal - $saleDiscount;
            $payments = $this->buildPayments($data['payments'] ?? [], $total);

            $sale = Sale::create([
                'customer_id' => $data['customer_id'] ?? null,
                'user_id' => $user->id,
                'subtotal' => $subtotal,
                'discount' => $saleDiscount,
                'total' => $total,
                'status' => SaleStatus::Completed,
            ]);

            foreach ($items as $item) {
                $sale->items()->create($item['attributes']);

                $this->recordStockMovement->handle(
                    $item['product'],
                    StockMovementType::Sale,
                    -$item['attributes']['quantity'],
                    $user,
                    $sale,
                    errorKey: "items.{$item['index']}.quantity",
                );
            }

            $sale->payments()->createMany($payments);

            return $sale;
        });
    }

    /**
     * @param  list<array{method: string, amount: int, received?: int|null}>  $payments
     * @return list<array{method: PaymentMethod, amount: int, received: int|null, change: int|null}>
     *
     * @throws ValidationException
     */
    private function buildPayments(array $payments, int $total): array
    {
        $result = [];
        $paid = 0;

        foreach ($payments as $index => $payment) {
            $method = PaymentMethod::from($payment['method']);
            $amount = (int) $payment['amount'];
            $received = null;
            $change = null;

            if ($method === PaymentMethod::Cash) {
                $received = (int) ($payment['received'] ?? $amount);

                if ($received < $amount) {
                    throw ValidationException::withMessages([
                        "payments.{$index}.received" => 'O valor recebido em dinheiro é menor que o valor do pagamento.',
                    ]);
                }

                $change = $received - $amount;
            }

            $paid += $amount;
            $result[] = ['method' => $method, 'amount' => $amount, 'received' => $received, 'change' => $change];
        }

        if ($paid !== $total) {
            throw ValidationException::withMessages([
                'payments' => $paid < $total
                    ? 'A soma dos pagamentos é menor que o total da venda.'
                    : 'A soma dos pagamentos é maior que o total da venda. Informe o troco no valor recebido em dinheiro.',
            ]);
        }

        return $result;
    }
}
