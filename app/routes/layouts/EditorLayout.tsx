import { AuthRequest } from '@/components/editor/auth/AuthRequest';
import { GlobalListeners } from '@/components/editor/GlobalListeners';
import { EditorSidebar } from '@/components/navigation/EditorSidebar';
import EditorHeader from '@/components/navigation/Header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/toast';
import { DaianaClientProvider } from '@/context/daiana/DaianaClientProvider';
import { Outlet } from 'react-router';

const Layout = () => {
    return (
        <DaianaClientProvider>
            <AuthRequest />
            <GlobalListeners />
            <SidebarProvider
                style={
                    {
                        '--sidebar-width': 'calc(var(--spacing) * 72)',
                        '--header-height': 'calc(var(--spacing) * 12)',
                    } as React.CSSProperties
                }
            >
                <EditorSidebar variant='inset' />
                <SidebarInset>
                    <EditorHeader />
                    <div className='flex flex-1 flex-col'>
                        <div className='@container/main flex flex-1 flex-col gap-2'>
                            <Outlet />
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>
            <Toaster />
        </DaianaClientProvider>
    );
};

export default Layout;
