<?php

namespace App\Enums;

enum StockMovementType: string
{
    case Entry = 'entry';
    case Sale = 'sale';
    case Adjustment = 'adjustment';
    case Return = 'return';
    case Cancellation = 'cancellation';

    public function label(): string
    {
        return match ($this) {
            self::Entry => 'Entrada',
            self::Sale => 'Venda',
            self::Adjustment => 'Ajuste',
            self::Return => 'Devolução',
            self::Cancellation => 'Cancelamento',
        };
    }
}
