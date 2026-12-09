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
        highlighted?: boolean;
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
                                    className={
                                        item.highlighted
                                            ? 'bg-sidebar-primary font-medium text-sidebar-primary-foreground shadow-xs hover:bg-sidebar-primary/90 hover:text-sidebar-primary-foreground active:bg-sidebar-primary/85 active:text-sidebar-primary-foreground'
                                            : undefined
                                    }
                                    render={
                                        item.onClick ? (
                                            <button type='button' className='flex w-full items-center gap-2' />
                                        ) : isInternal ? (
                                            <Link to={item.url} className='flex w-full items-center gap-2' />
                                        ) : (
                                            <a
                                                href={item.url}
                                                target='_blank'
                                                rel='noopener noreferrer'
                                                className='flex w-full items-center gap-2'
                                            />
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
