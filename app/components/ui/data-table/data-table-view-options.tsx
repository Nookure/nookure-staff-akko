import type { RowData, Table } from '@tanstack/react-table';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTranslation } from '@/i18n/i18n';
import type { DataTableFeatures } from './data-table-features';

interface DataTableViewOptionsProps<TData extends RowData> {
    table: Table<DataTableFeatures, TData>;
}

export function DataTableViewOptions<TData extends RowData>({ table }: DataTableViewOptionsProps<TData>) {
    const { t } = useTranslation();

    const hideableColumns = table.getAllColumns().filter((column) => column.getCanHide());
    if (hideableColumns.length === 0) {
        return null;
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger render={<Button type='button' variant='outline' size='sm' className='h-8 gap-1.5' />}>
                <SlidersHorizontal className='size-3.5' aria-hidden='true' />
                <span className='hidden sm:inline'>{t('dashboard.table.columns')}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuGroup>
                    <DropdownMenuLabel>{t('dashboard.table.columns')}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {hideableColumns.map((column) => {
                        const label =
                            typeof column.columnDef.meta === 'object' &&
                            column.columnDef.meta !== null &&
                            'label' in column.columnDef.meta
                                ? String((column.columnDef.meta as { label?: string }).label ?? column.id)
                                : column.id;

                        return (
                            <DropdownMenuCheckboxItem
                                key={column.id}
                                className='capitalize'
                                checked={column.getIsVisible()}
                                onCheckedChange={(value) => column.toggleVisibility(!!value)}
                            >
                                {label}
                            </DropdownMenuCheckboxItem>
                        );
                    })}
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
