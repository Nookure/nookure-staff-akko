import * as React from 'react';
import type { Icon } from '@tabler/icons-react';
import { Link } from 'react-router';
import {
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';

export const SecondaryNavigation = ({
    items,
    ...props
}: {
    items: {
        title: string;
        url: string;
        icon: Icon;
        onClick?: () => void;
    }[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) => {
    return (
        <SidebarGroup {...props}>
            <SidebarGroupContent>
                <SidebarMenu>
                    {items.map((item) => {
                        const isInternal = item.url.startsWith('/') || item.url.startsWith('#');
                        return (
                            <SidebarMenuItem key={item.title}>
                                <SidebarMenuButton
                                    tooltip={item.title}
                                    onClick={item.onClick}
                                    render={
                                        item.onClick ? (
                                            <button type='button' className='flex w-full items-center gap-2' />
                                        ) : isInternal ? (
                                            <Link to={item.url} className='flex w-full items-center gap-2' />
                                        ) : (
                                            <a href={item.url} className='flex w-full items-center gap-2' />
                                        )
                                    }
                                >
                                    <item.icon className='size-4' />
                                    <span>{item.title}</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        );
                    })}
                </SidebarMenu>
            </SidebarGroupContent>
        </SidebarGroup>
    );
};
