<?php

namespace App\Http\Requests;

use App\Enums\StockMovementType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StockMovementRequest extends FormRequest
{
    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'type' => ['required', Rule::in([StockMovementType::Entry->value, StockMovementType::Adjustment->value])],
            'quantity' => [
                'required',
                'integer',
                'not_in:0',
                Rule::when($this->input('type') === StockMovementType::Entry->value, ['min:1']),
            ],
            'notes' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function attributes(): array
    {
        return [
            'product_id' => 'produto',
            'type' => 'tipo',
            'quantity' => 'quantidade',
            'notes' => 'observação',
        ];
    }
}
