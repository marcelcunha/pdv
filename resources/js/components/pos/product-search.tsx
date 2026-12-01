import { Barcode, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { money } from '@/lib/format';
import { http } from '@/lib/http';
import { cn } from '@/lib/utils';
import pos from '@/routes/pos';
import type { PosProduct } from '@/types';

/**
 * Search box for the POS. Typing shows suggestions; Enter adds the exact
 * barcode/SKU match (or the only/highlighted result), so a barcode scanner
 * works out of the box.
 */
export function ProductSearch({
    onSelect,
    inputRef,
}: {
    onSelect: (product: PosProduct) => void;
    inputRef: React.RefObject<HTMLInputElement | null>;
}) {
    const [term, setTerm] = useState('');
    const [results, setResults] = useState<PosProduct[]>([]);
    const [highlight, setHighlight] = useState(0);
    const [open, setOpen] = useState(false);
    const controller = useRef<AbortController | null>(null);

    const fetchResults = async (q: string): Promise<PosProduct[]> => {
        controller.current?.abort();
        controller.current = new AbortController();

        return http<PosProduct[]>(pos.products({ query: { q } }).url, {
            signal: controller.current.signal,
        });
    };

    useEffect(() => {
        const q = term.trim();

        if (q.length < 2) {
            setResults([]);

            return;
        }

        const timer = setTimeout(() => {
            fetchResults(q)
                .then((data) => {
                    setResults(data);
                    setHighlight(0);
                    setOpen(true);
                })
                .catch(() => {});
        }, 250);

        return () => clearTimeout(timer);
    }, [term]);

    const choose = (product: PosProduct) => {
        onSelect(product);
        setTerm('');
        setResults([]);
        setOpen(false);
        inputRef.current?.focus();
    };

    const handleEnter = async () => {
        const q = term.trim();

        if (q === '') {
            return;
        }

        let list = results;

        // Scanner input arrives faster than the debounce: query right away.
        if (list.length === 0 || !open) {
            try {
                list = await fetchResults(q);
            } catch {
                return;
            }
        }

        const pick =
            list.find((p) => p.exact) ??
            (list.length === 1 ? list[0] : list[highlight]);

        if (pick) {
            choose(pick);
        } else {
            toast.error(`Nenhum produto encontrado para "${q}".`);
            setTerm('');
        }
    };

    return (
        <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
                ref={inputRef}
                autoFocus
                className="h-12 pr-10 pl-9 text-base"
                placeholder="Bipe o código de barras ou digite nome / SKU"
                value={term}
                onChange={(e) => setTerm(e.target.value)}
                onFocus={() => results.length > 0 && setOpen(true)}
                onBlur={() => setTimeout(() => setOpen(false), 150)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleEnter();
                    } else if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setHighlight((h) =>
                            Math.min(h + 1, results.length - 1),
                        );
                    } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setHighlight((h) => Math.max(h - 1, 0));
                    } else if (e.key === 'Escape') {
                        setOpen(false);
                    }
                }}
            />
            <Barcode className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-muted-foreground" />

            {open && results.length > 0 && (
                <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-md border bg-popover p-1 shadow-lg">
                    {results.map((product, i) => (
                        <li key={product.id}>
                            <button
                                type="button"
                                className={cn(
                                    'flex w-full items-center justify-between gap-4 rounded-sm px-3 py-2 text-left text-sm',
                                    i === highlight && 'bg-accent',
                                )}
                                onMouseEnter={() => setHighlight(i)}
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => choose(product)}
                            >
                                <span>
                                    <span className="font-medium">
                                        {product.name}
                                    </span>
                                    <span className="ml-2 font-mono text-xs text-muted-foreground">
                                        {product.sku}
                                    </span>
                                </span>
                                <span className="flex items-center gap-3 tabular-nums">
                                    <span
                                        className={cn(
                                            'text-xs',
                                            product.stock <= 0
                                                ? 'text-destructive'
                                                : 'text-muted-foreground',
                                        )}
                                    >
                                        {product.stock} em estoque
                                    </span>
                                    {money(product.sale_price)}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
