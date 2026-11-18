'use client';

import type { Icon } from '@tabler/icons-react';
import { Link } from 'react-router';
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';

export interface NavMainItem {
    title: string;
    url: string;
    icon?: Icon;
    isActive?: boolean;
    badge?: string | number;
}

export const MainNavigation = ({ items, label = 'Main' }: { items: NavMainItem[]; label?: string }) => {
    return (
        <SidebarGroup>
            {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map((item) => (
                        <SidebarMenuItem key={item.title}>
                            <SidebarMenuButton
                                isActive={item.isActive}
                                tooltip={item.title}
                                render={<Link to={item.url} className='flex w-full items-center gap-2 font-medium' />}
                            >
                                {item.icon && <item.icon className='size-4' />}
                                <span className='truncate'>{item.title}</span>
                                {item.badge != null && (
                                    <span className='ml-auto rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary'>
                                        {item.badge}
                                    </span>
                                )}
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    ))}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
};
