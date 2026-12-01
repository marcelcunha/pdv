<?php

namespace App\Http\Requests;

use App\Models\Product;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProductRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'active' => $this->boolean('active'),
            'barcode' => $this->filled('barcode') ? trim((string) $this->input('barcode')) : null,
            'sku' => strtoupper(trim((string) $this->input('sku'))),
        ]);
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var Product|null $product */
        $product = $this->route('product');

        return [
            'name' => ['required', 'string', 'max:255'],
            'category_id' => ['nullable', 'integer', 'exists:categories,id'],
            'sku' => ['required', 'string', 'max:50', Rule::unique('products')->ignore($product)],
            'barcode' => ['nullable', 'string', 'max:50', Rule::unique('products')->ignore($product)],
            'size' => ['nullable', 'string', 'max:20'],
            'color' => ['nullable', 'string', 'max:50'],
            'cost_price' => ['required', 'integer', 'min:0'],
            'sale_price' => ['required', 'integer', 'min:1'],
            'min_stock' => ['required', 'integer', 'min:0'],
            'active' => ['boolean'],
            'initial_stock' => [Rule::prohibitedIf($product !== null), 'nullable', 'integer', 'min:0'],
        ];
    }

    public function attributes(): array
    {
        return [
            'name' => 'nome',
            'category_id' => 'categoria',
            'sku' => 'SKU',
            'barcode' => 'código de barras',
            'size' => 'tamanho',
            'color' => 'cor',
            'cost_price' => 'preço de custo',
            'sale_price' => 'preço de venda',
            'min_stock' => 'estoque mínimo',
            'initial_stock' => 'estoque inicial',
        ];
    }
}
