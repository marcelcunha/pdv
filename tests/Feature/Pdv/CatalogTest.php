<?php

namespace Tests\Feature\Pdv;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CatalogTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_pdv_pages(): void
    {
        foreach (['pos.index', 'products.index', 'customers.index', 'sales.index', 'stock.index', 'categories.index'] as $route) {
            $this->get(route($route))->assertRedirect(route('login'));
        }
    }

    public function test_pages_render_for_authenticated_users(): void
    {
        $this->actingAs(User::factory()->create());
        $product = Product::factory()->create();
        $customer = Customer::factory()->create();

        $this->get(route('products.index', ['search' => 'x', 'low_stock' => 1]))->assertOk();
        $this->get(route('products.create'))->assertOk();
        $this->get(route('products.edit', $product))->assertOk();
        $this->get(route('categories.index'))->assertOk();
        $this->get(route('customers.index'))->assertOk();
        $this->get(route('customers.create'))->assertOk();
        $this->get(route('customers.show', $customer))->assertOk();
        $this->get(route('customers.edit', $customer))->assertOk();
        $this->get(route('stock.index', ['product_id' => $product->id]))->assertOk();
    }

    public function test_product_can_be_created_with_initial_stock(): void
    {
        $this->actingAs(User::factory()->create());
        $category = Category::factory()->create();

        $this->post(route('products.store'), [
            'name' => 'Camiseta Básica M Preta',
            'category_id' => $category->id,
            'sku' => 'cam-001',
            'barcode' => '7890000000001',
            'size' => 'M',
            'color' => 'Preta',
            'cost_price' => 2500,
            'sale_price' => 5990,
            'min_stock' => 2,
            'active' => '1',
            'initial_stock' => 12,
        ])->assertRedirect(route('products.index'));

        $product = Product::firstOrFail();
        $this->assertSame('CAM-001', $product->sku);
        $this->assertSame(12, $product->stock);
        $this->assertSame(1, $product->stockMovements()->count());
    }

    public function test_product_update_does_not_change_stock(): void
    {
        $this->actingAs(User::factory()->create());
        $product = Product::factory()->withStock(5)->create();

        $this->put(route('products.update', $product), [
            ...$product->only(['name', 'sku', 'cost_price', 'min_stock']),
            'sale_price' => 9900,
            'stock' => 999,
        ])->assertRedirect(route('products.index'));

        $product->refresh();
        $this->assertSame(9900, $product->sale_price);
        $this->assertSame(5, $product->stock);
    }

    public function test_duplicate_sku_is_rejected(): void
    {
        $this->actingAs(User::factory()->create());
        Product::factory()->create(['sku' => 'ABC-1']);

        $this->post(route('products.store'), [
            'name' => 'X', 'sku' => 'abc-1', 'cost_price' => 0, 'sale_price' => 100, 'min_stock' => 0,
        ])->assertSessionHasErrors('sku');
    }

    public function test_stock_entry_and_adjustment(): void
    {
        $this->actingAs(User::factory()->create());
        $product = Product::factory()->create();

        $this->post(route('stock.store'), ['product_id' => $product->id, 'type' => 'entry', 'quantity' => 10])
            ->assertSessionHasNoErrors();
        $this->post(route('stock.store'), ['product_id' => $product->id, 'type' => 'adjustment', 'quantity' => -3, 'notes' => 'Avaria'])
            ->assertSessionHasNoErrors();
        $this->post(route('stock.store'), ['product_id' => $product->id, 'type' => 'adjustment', 'quantity' => -30])
            ->assertSessionHasErrors('quantity');
        $this->post(route('stock.store'), ['product_id' => $product->id, 'type' => 'entry', 'quantity' => -1])
            ->assertSessionHasErrors('quantity');
        $this->post(route('stock.store'), ['product_id' => $product->id, 'type' => 'sale', 'quantity' => 1])
            ->assertSessionHasErrors('type');

        $this->assertSame(7, $product->refresh()->stock);
    }

    public function test_customer_cpf_is_normalized_and_unique(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post(route('customers.store'), ['name' => 'Maria', 'cpf' => '123.456.789-01'])
            ->assertSessionHasNoErrors();
        $this->assertSame('12345678901', Customer::firstOrFail()->cpf);

        $this->post(route('customers.store'), ['name' => 'João', 'cpf' => '12345678901'])
            ->assertSessionHasErrors('cpf');
    }

    public function test_customer_can_be_created_via_json_from_pos(): void
    {
        $this->actingAs(User::factory()->create());

        $this->postJson(route('customers.store'), ['name' => 'Ana'])
            ->assertCreated()
            ->assertJsonPath('name', 'Ana');

        $this->getJson(route('customers.search', ['q' => 'an']))
            ->assertOk()
            ->assertJsonPath('0.name', 'Ana');
    }

    public function test_category_crud(): void
    {
        $this->actingAs(User::factory()->create());

        $this->post(route('categories.store'), ['name' => 'Vestidos'])->assertSessionHasNoErrors();
        $category = Category::firstOrFail();
        $this->put(route('categories.update', $category), ['name' => 'Saias'])->assertSessionHasNoErrors();
        $this->assertSame('Saias', $category->refresh()->name);
        $this->delete(route('categories.destroy', $category));
        $this->assertSame(0, Category::count());
    }
}
