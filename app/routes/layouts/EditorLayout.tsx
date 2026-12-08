import { AuthRequest } from '@/components/editor/auth/AuthRequest';
import { PlayerInspectDialog } from '@/components/editor/dashboard/PlayerInspectDialog';
import { GlobalListeners } from '@/components/editor/GlobalListeners';
import { CreatePunishmentModal } from '@/components/editor/punishments/CreatePunishmentModal';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { EditorSidebar } from '@/components/navigation/EditorSidebar';
import EditorHeader from '@/components/navigation/Header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/toast';
import { DaianaClientProvider } from '@/context/daiana/DaianaClientProvider';
import { useGlobalModalsStore } from '@/store/player-inspect-store';
import { useState } from 'react';
import { Outlet } from 'react-router';

const Layout = () => {
    const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

    const inspected = useGlobalModalsStore((state) => state.inspected);
    const closePlayerInspect = useGlobalModalsStore((state) => state.closePlayerInspect);
    const openCreatePunishment = useGlobalModalsStore((state) => state.openCreatePunishment);
    const createPunishmentOpen = useGlobalModalsStore((state) => state.createPunishmentOpen);
    const createPunishmentTarget = useGlobalModalsStore((state) => state.createPunishmentTarget);
    const createPunishmentActionIds = useGlobalModalsStore((state) => state.createPunishmentActionIds);
    const setCreatePunishmentOpen = useGlobalModalsStore((state) => state.setCreatePunishmentOpen);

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
                    <EditorHeader onOpenCommandPalette={() => setCommandPaletteOpen(true)} />
                    <div className='flex flex-1 flex-col'>
                        <div className='@container/main flex flex-1 flex-col gap-2'>
                            <Outlet />
                        </div>
                    </div>
                </SidebarInset>
            </SidebarProvider>

            <CommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} />

            <PlayerInspectDialog
                player={inspected?.player ?? null}
                isOnline={inspected?.isOnline ?? true}
                onClose={closePlayerInspect}
                onSanctionPlayer={(username) => openCreatePunishment({ target: username })}
            />

            <CreatePunishmentModal
                open={createPunishmentOpen}
                onOpenChange={setCreatePunishmentOpen}
                initialTarget={createPunishmentTarget}
                initialAttachedActionIds={createPunishmentActionIds}
            />

            <Toaster />
        </DaianaClientProvider>
    );
};

export default Layout;
