import { Badge } from '@/components/ui/badge';
import { saleStatusLabels } from '@/lib/format';
import type { SaleStatus } from '@/types';

export function SaleStatusBadge({ status }: { status: SaleStatus }) {
    return (
        <Badge variant={status === 'cancelled' ? 'destructive' : 'secondary'}>
            {saleStatusLabels[status]}
        </Badge>
    );
}
