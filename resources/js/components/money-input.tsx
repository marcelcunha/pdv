import { useState } from 'react';
import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';
import { money, parseMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

type MoneyInputProps = Omit<
    ComponentProps<'input'>,
    'value' | 'defaultValue' | 'onChange' | 'type'
> & {
    /** Controlled value in cents. */
    value?: number;
    /** Uncontrolled initial value in cents (for use inside <Form>). */
    defaultValue?: number;
    onValueChange?: (cents: number) => void;
};

/**
 * Currency input that types like a cash register: digits fill from the right.
 * When `name` is given, a hidden input submits the value in cents.
 */
export function MoneyInput({
    value,
    defaultValue = 0,
    onValueChange,
    name,
    className,
    ...props
}: MoneyInputProps) {
    const [internal, setInternal] = useState(defaultValue);
    const cents = value ?? internal;

    return (
        <>
            <Input
                {...props}
                type="text"
                inputMode="numeric"
                className={cn('text-right tabular-nums', className)}
                value={money(cents)}
                onChange={(e) => {
                    const next = parseMoney(e.target.value);
                    setInternal(next);
                    onValueChange?.(next);
                }}
                onFocus={(e) => e.target.select()}
            />
            {name && <input type="hidden" name={name} value={cents} />}
        </>
    );
}
