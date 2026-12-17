import { AuthRequest } from '@/components/editor/auth/AuthRequest';
import { GlobalListeners } from '@/components/editor/GlobalListeners';
import { ProtocolOutdatedDialog } from '@/components/editor/ProtocolOutdatedDialog';
import { PlayerDetailModal } from '@/components/editor/players/PlayerDetailModal';
import { CreatePunishmentModal } from '@/components/editor/punishments/CreatePunishmentModal';
import { EscalationReviewModal } from '@/components/editor/punishments/EscalationReviewModal';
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
    const inspectPlayer = useGlobalModalsStore((state) => state.inspectPlayer);
    const closePlayerInspect = useGlobalModalsStore((state) => state.closePlayerInspect);
    const createPunishmentOpen = useGlobalModalsStore((state) => state.createPunishmentOpen);
    const createPunishmentTarget = useGlobalModalsStore((state) => state.createPunishmentTarget);
    const createPunishmentActionIds = useGlobalModalsStore((state) => state.createPunishmentActionIds);
    const setCreatePunishmentOpen = useGlobalModalsStore((state) => state.setCreatePunishmentOpen);

    return (
        <DaianaClientProvider>
            <AuthRequest />
            <GlobalListeners />
            <ProtocolOutdatedDialog />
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

            <PlayerDetailModal
                playerUuid={inspected?.player.uuid ?? null}
                playerName={inspected?.player.username ?? null}
                open={Boolean(inspected)}
                onOpenChange={(open) => {
                    if (!open) closePlayerInspect();
                }}
                onSelectPlayer={(next) => inspectPlayer({ uuid: next.uuid, username: next.username })}
            />

            <CreatePunishmentModal
                open={createPunishmentOpen}
                onOpenChange={setCreatePunishmentOpen}
                initialTarget={createPunishmentTarget}
                initialAttachedActionIds={createPunishmentActionIds}
            />

            <EscalationReviewModal />

            <Toaster />
        </DaianaClientProvider>
    );
};

export default Layout;
