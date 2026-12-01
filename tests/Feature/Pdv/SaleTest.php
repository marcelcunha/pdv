<?php

namespace Tests\Feature\Pdv;

use App\Actions\Stock\RecordStockMovement;
use App\Enums\PaymentMethod;
use App\Enums\SaleStatus;
use App\Enums\StockMovementType;
use App\Models\Customer;
use App\Models\Product;
use App\Models\Sale;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SaleTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    private function product(int $price, int $stock): Product
    {
        $product = Product::factory()->create(['sale_price' => $price]);

        app(RecordStockMovement::class)->handle($product, StockMovementType::Entry, $stock, $this->user);

        return $product->refresh();
    }

    public function test_sale_with_mixed_payment_and_discounts_decrements_stock(): void
    {
        $shirt = $this->product(5000, 10);
        $pants = $this->product(12000, 3);
        $customer = Customer::factory()->create();

        // subtotal = 2*5000 - 1000 + 12000 = 21000; sale discount 1000 -> total 20000
        $response = $this->post(route('sales.store'), [
            'customer_id' => $customer->id,
            'discount' => 1000,
            'items' => [
                ['product_id' => $shirt->id, 'quantity' => 2, 'discount' => 1000],
                ['product_id' => $pants->id, 'quantity' => 1],
            ],
            'payments' => [
                ['method' => 'pix', 'amount' => 15000],
                ['method' => 'cash', 'amount' => 5000, 'received' => 10000],
            ],
        ]);

        $sale = Sale::firstOrFail();
        $response->assertRedirect(route('sales.show', $sale));

        $this->assertSame(21000, $sale->subtotal);
        $this->assertSame(20000, $sale->total);
        $this->assertSame($customer->id, $sale->customer_id);
        $this->assertSame(8, $shirt->refresh()->stock);
        $this->assertSame(2, $pants->refresh()->stock);

        $cash = $sale->payments->firstWhere('method', PaymentMethod::Cash);
        $this->assertSame(5000, $cash?->change);
        $this->assertSame(2, $sale->stockMovements()->count());
    }

    public function test_prices_come_from_the_database_not_the_client(): void
    {
        $product = $this->product(5000, 5);

        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 1]],
            'payments' => [['method' => 'credit', 'amount' => 5000]],
        ])->assertSessionHasNoErrors();

        $this->assertSame(5000, Sale::firstOrFail()->total);
    }

    public function test_insufficient_payment_is_rejected(): void
    {
        $product = $this->product(5000, 5);

        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payments' => [['method' => 'debit', 'amount' => 4000]],
        ])->assertSessionHasErrors('payments');

        $this->assertSame(0, Sale::count());
        $this->assertSame(5, $product->refresh()->stock);
    }

    public function test_cash_received_less_than_amount_is_rejected(): void
    {
        $product = $this->product(5000, 5);

        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payments' => [['method' => 'cash', 'amount' => 5000, 'received' => 2000]],
        ])->assertSessionHasErrors('payments.0.received');
    }

    public function test_insufficient_stock_rolls_back_the_whole_sale(): void
    {
        $a = $this->product(1000, 5);
        $b = $this->product(1000, 1);

        $this->post(route('sales.store'), [
            'items' => [
                ['product_id' => $a->id, 'quantity' => 2],
                ['product_id' => $b->id, 'quantity' => 2],
            ],
            'payments' => [['method' => 'pix', 'amount' => 4000]],
        ])->assertSessionHasErrors('items.1.quantity');

        $this->assertSame(0, Sale::count());
        $this->assertSame(5, $a->refresh()->stock);
        $this->assertSame(1, $b->refresh()->stock);
    }

    public function test_discount_greater_than_item_value_is_rejected(): void
    {
        $product = $this->product(1000, 5);

        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1, 'discount' => 2000]],
            'payments' => [],
        ])->assertSessionHasErrors('items.0.discount');
    }

    public function test_inactive_products_cannot_be_sold(): void
    {
        $product = $this->product(1000, 5);
        $product->update(['active' => false]);

        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => 1]],
            'payments' => [['method' => 'pix', 'amount' => 1000]],
        ])->assertSessionHasErrors('items.0.product_id');
    }

    private function makeSale(Product $product, int $quantity): Sale
    {
        $this->post(route('sales.store'), [
            'items' => [['product_id' => $product->id, 'quantity' => $quantity]],
            'payments' => [['method' => 'pix', 'amount' => $product->sale_price * $quantity]],
        ])->assertSessionHasNoErrors();

        return Sale::latest('id')->firstOrFail();
    }

    public function test_partial_return_restores_stock(): void
    {
        $product = $this->product(1000, 10);
        $sale = $this->makeSale($product, 3);
        $item = $sale->items->first();

        $this->post(route('sales.return', $sale), [
            'items' => [['sale_item_id' => $item?->id, 'quantity' => 2]],
        ])->assertSessionHasNoErrors();

        $this->assertSame(9, $product->refresh()->stock);
        $this->assertSame(2, $item?->refresh()->returned_quantity);

        $this->post(route('sales.return', $sale), [
            'items' => [['sale_item_id' => $item?->id, 'quantity' => 2]],
        ])->assertSessionHasErrors('items.0.quantity');

        $this->assertSame(9, $product->refresh()->stock);
    }

    public function test_cancel_returns_remaining_items_to_stock(): void
    {
        $product = $this->product(1000, 10);
        $sale = $this->makeSale($product, 4);
        $item = $sale->items->first();

        $this->post(route('sales.return', $sale), [
            'items' => [['sale_item_id' => $item?->id, 'quantity' => 1]],
        ]);

        $this->post(route('sales.cancel', $sale), ['reason' => 'Desistência'])
            ->assertRedirect(route('sales.show', $sale));

        $sale->refresh();
        $this->assertSame(SaleStatus::Cancelled, $sale->status);
        $this->assertSame(10, $product->refresh()->stock);

        $this->post(route('sales.cancel', $sale))->assertSessionHasErrors('sale');
        $this->assertSame(10, $product->refresh()->stock);

        $this->post(route('sales.return', $sale), [
            'items' => [['sale_item_id' => $item?->id, 'quantity' => 1]],
        ])->assertSessionHasErrors('items');
    }

    public function test_sale_pages_render(): void
    {
        $product = $this->product(1000, 10);
        $sale = $this->makeSale($product, 1);

        $this->get(route('sales.index'))->assertOk();
        $this->get(route('sales.show', $sale))->assertOk();
        $this->get(route('pos.index'))->assertOk();
        $this->get(route('dashboard'))->assertOk();
    }

    public function test_pos_product_search_returns_exact_barcode_match(): void
    {
        $product = $this->product(1000, 10);
        Product::factory()->count(3)->create();

        $this->getJson(route('pos.products', ['q' => $product->barcode]))
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $product->id)
            ->assertJsonPath('0.exact', true);
    }
}
