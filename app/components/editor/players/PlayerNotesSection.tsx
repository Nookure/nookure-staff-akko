import { RelativeTime } from '@/components/editor/shared/RelativeTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { useDaiana } from '@/hooks/daiana';
import { useTranslation } from '@/i18n/i18n';
import {
    canCreateNotes,
    canDeleteNote,
    canEditNote,
    canSeeAdminNotes,
    canSeeNotes,
    MAX_NOTE_LENGTH,
} from '@/lib/player';
import { formatActionFullDate, normalizeTimestampMs } from '@/lib/utils';
import type { Pagination } from '@/protocol/action';
import {
    CreatePlayerNoteRequest,
    CreatePlayerNoteResponse,
    DeletePlayerNoteRequest,
    DeletePlayerNoteResponse,
    PlayerNotesQueryRequest,
    PlayerNotesQueryResponse,
    UpdatePlayerNoteRequest,
    UpdatePlayerNoteResponse,
    type PlayerNoteEntry,
} from '@/protocol/player';
import { usePlayerStore } from '@/store/player-store';
import { useUserStore } from '@/store/user-store';
import {
    Bell,
    ChevronLeft,
    ChevronRight,
    Edit3,
    Loader2,
    Lock,
    Plus,
    ShieldAlert,
    StickyNote,
    Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type NoteFilter = 'all' | 'active' | 'showOnJoin';

interface PlayerNotesSectionProps {
    playerUuid: string;
    playerUsername: string;
    notes: PlayerNoteEntry[];
    variant: 'modal' | 'page';
}

export const PlayerNotesSection = ({
    playerUuid,
    playerUsername,
    notes,
    variant,
}: PlayerNotesSectionProps) => {
    const { t } = useTranslation();
    const { serverApi, isAuthenticated } = useDaiana();
    const hasPermission = useUserStore((state) => state.hasPermission);
    const userPermissions = useUserStore((state) => state.user.permissions);
    const currentUserUuid = useUserStore((state) => state.user.senderUuid);

    const upsertNoteInProfile = usePlayerStore((state) => state.upsertNoteInProfile);
    const removeNoteFromProfile = usePlayerStore((state) => state.removeNoteFromProfile);

    void userPermissions;
    const allowViewNotes = canSeeNotes(hasPermission);
    const allowAdminNotes = canSeeAdminNotes(hasPermission);
    const allowCreateNotes = canCreateNotes(hasPermission);

    const [filter, setFilter] = useState<NoteFilter>('all');

    // Optional server-paginated query in full-screen mode when filter changes or pagination is used
    const [queriedNotes, setQueriedNotes] = useState<PlayerNoteEntry[] | null>(null);
    const [notesPagination, setNotesPagination] = useState<Pagination | null>(null);
    const [notesPage, setNotesPage] = useState(1);
    const [loadingQuery, setLoadingQuery] = useState(false);

    // Create note form state
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newNoteText, setNewNoteText] = useState('');
    const [newShowOnJoin, setNewShowOnJoin] = useState(false);
    const [newAdminOnly, setNewAdminOnly] = useState(false);
    const [creating, setCreating] = useState(false);

    // Edit note state
    const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
    const [editText, setEditText] = useState('');
    const [editActive, setEditActive] = useState(true);
    const [editShowOnJoin, setEditShowOnJoin] = useState(false);
    const [editAdminOnly, setEditAdminOnly] = useState(false);
    const [savingEdit, setSavingEdit] = useState(false);

    // Delete confirmation state
    const [noteToDelete, setNoteToDelete] = useState<PlayerNoteEntry | null>(null);
    const [deleting, setDeleting] = useState(false);

    // Query paginated notes on page variant when navigating pages or applying server filters
    useEffect(() => {
        if (variant !== 'page' || !allowViewNotes || !serverApi || !isAuthenticated) {
            setQueriedNotes(null);
            setNotesPagination(null);
            return;
        }
        if (filter === 'all' && notesPage === 1) {
            setQueriedNotes(null);
            setNotesPagination(null);
            return;
        }

        let cancelled = false;
        setLoadingQuery(true);
        const req = PlayerNotesQueryRequest.create({
            playerUuid: playerUuid || undefined,
            playerName: !playerUuid ? playerUsername : undefined,
            active: filter === 'active' ? true : undefined,
            showOnJoin: filter === 'showOnJoin' ? true : undefined,
            page: notesPage,
            pageSize: 20,
        });

        serverApi
            .sendRequest(req, PlayerNotesQueryRequest, PlayerNotesQueryResponse)
            .then((res) => {
                if (cancelled) return;
                setQueriedNotes(res.notes);
                setNotesPagination(res.pagination ?? null);
            })
            .catch((err) => {
                if (!cancelled) console.error('Failed to query PlayerNotesQueryRequest:', err);
            })
            .finally(() => {
                if (!cancelled) setLoadingQuery(false);
            });

        return () => {
            cancelled = true;
        };
    }, [allowViewNotes, filter, isAuthenticated, notesPage, playerUsername, playerUuid, serverApi, variant]);

    const displayedNotes = useMemo(() => {
        if (queriedNotes !== null) return queriedNotes;
        if (filter === 'active') return notes.filter((n) => n.active);
        if (filter === 'showOnJoin') return notes.filter((n) => n.showOnJoin);
        return notes;
    }, [filter, notes, queriedNotes]);

    const handleCreateNote = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newNoteText.trim();
        if (!trimmed || !serverApi || !isAuthenticated || !allowCreateNotes) return;

        setCreating(true);
        try {
            const req = CreatePlayerNoteRequest.create({
                target: playerUuid || playerUsername,
                note: trimmed,
                showOnJoin: newShowOnJoin,
                showOnlyToAdministrators: allowAdminNotes ? newAdminOnly : false,
            });
            const res = await serverApi.sendRequest(req, CreatePlayerNoteRequest, CreatePlayerNoteResponse);
            if (res.success && res.note) {
                upsertNoteInProfile(playerUuid || res.note.player?.uuid || '', res.note);
                setNewNoteText('');
                setNewShowOnJoin(false);
                setNewAdminOnly(false);
                setShowCreateForm(false);
                setFilter('all');
                setNotesPage(1);
                toast.add({
                    type: 'success',
                    title: t('playerProfile.notes.title'),
                    description: t('playerProfile.notes.createdSuccess'),
                });
            } else {
                toast.add({
                    type: 'error',
                    title: t('playerProfile.notes.title'),
                    description: res.errorMessage || t('playerProfile.notes.actionError'),
                });
            }
        } catch (err) {
            console.error('Failed to create player note:', err);
            toast.add({
                type: 'error',
                title: t('playerProfile.notes.title'),
                description: err instanceof Error ? err.message : t('playerProfile.notes.actionError'),
            });
        } finally {
            setCreating(false);
        }
    };

    const startEditing = (note: PlayerNoteEntry) => {
        setEditingNoteId(note.id);
        setEditText(note.note);
        setEditActive(note.active);
        setEditShowOnJoin(note.showOnJoin);
        setEditAdminOnly(note.showOnlyToAdministrators);
    };

    const handleSaveEdit = async (note: PlayerNoteEntry) => {
        const trimmed = editText.trim();
        if (!trimmed || !serverApi || !isAuthenticated) return;

        setSavingEdit(true);
        try {
            const req = UpdatePlayerNoteRequest.create({
                noteId: note.id,
                note: trimmed,
                active: editActive,
                showOnJoin: editShowOnJoin,
                showOnlyToAdministrators: allowAdminNotes ? editAdminOnly : undefined,
            });
            const res = await serverApi.sendRequest(req, UpdatePlayerNoteRequest, UpdatePlayerNoteResponse);
            if (res.success && res.note) {
                upsertNoteInProfile(playerUuid || res.note.player?.uuid || '', res.note);
                if (queriedNotes !== null) {
                    setQueriedNotes((prev) => (prev ? prev.map((n) => (n.id === res.note!.id ? res.note! : n)) : prev));
                }
                setEditingNoteId(null);
                toast.add({
                    type: 'success',
                    title: t('playerProfile.notes.title'),
                    description: t('playerProfile.notes.updatedSuccess'),
                });
            } else {
                toast.add({
                    type: 'error',
                    title: t('playerProfile.notes.title'),
                    description: res.errorMessage || t('playerProfile.notes.actionError'),
                });
            }
        } catch (err) {
            console.error('Failed to update player note:', err);
            toast.add({
                type: 'error',
                title: t('playerProfile.notes.title'),
                description: err instanceof Error ? err.message : t('playerProfile.notes.actionError'),
            });
        } finally {
            setSavingEdit(false);
        }
    };

    const handleConfirmDelete = async () => {
        if (!noteToDelete || !serverApi || !isAuthenticated) return;
        const targetNote = noteToDelete;
        setDeleting(true);
        try {
            const req = DeletePlayerNoteRequest.create({ noteId: targetNote.id });
            const res = await serverApi.sendRequest(req, DeletePlayerNoteRequest, DeletePlayerNoteResponse);
            if (res.success) {
                removeNoteFromProfile(playerUuid || targetNote.player?.uuid || '', targetNote.id);
                if (queriedNotes !== null) {
                    setQueriedNotes((prev) => (prev ? prev.filter((n) => n.id !== targetNote.id) : prev));
                }
                setNoteToDelete(null);
                toast.add({
                    type: 'success',
                    title: t('playerProfile.notes.title'),
                    description: t('playerProfile.notes.deletedSuccess'),
                });
            } else {
                toast.add({
                    type: 'error',
                    title: t('playerProfile.notes.title'),
                    description: res.errorMessage || t('playerProfile.notes.actionError'),
                });
            }
        } catch (err) {
            console.error('Failed to delete player note:', err);
            toast.add({
                type: 'error',
                title: t('playerProfile.notes.title'),
                description: err instanceof Error ? err.message : t('playerProfile.notes.actionError'),
            });
        } finally {
            setDeleting(false);
        }
    };

    if (!allowViewNotes) {
        return (
            <div className='flex items-center justify-center gap-2 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-xs text-muted-foreground'>
                <Lock className='size-4' />
                <span>{t('playerProfile.notes.noPermission')}</span>
            </div>
        );
    }

    return (
        <div className='space-y-3'>
            {/* Controls bar */}
            <div className='flex flex-wrap items-center justify-between gap-2'>
                <div className='flex flex-wrap items-center gap-1'>
                    {(
                        [
                            ['all', t('playerProfile.notes.filterAll')],
                            ['active', t('playerProfile.notes.filterActive')],
                            ['showOnJoin', t('playerProfile.notes.filterShowOnJoin')],
                        ] as const
                    ).map(([key, label]) => (
                        <Button
                            key={key}
                            type='button'
                            size='xs'
                            variant={filter === key ? 'secondary' : 'ghost'}
                            onClick={() => {
                                setFilter(key);
                                setNotesPage(1);
                            }}
                        >
                            {label}
                        </Button>
                    ))}
                </div>

                {allowCreateNotes && (
                    <Button
                        type='button'
                        size='xs'
                        variant={showCreateForm ? 'outline' : 'default'}
                        onClick={() => setShowCreateForm((v) => !v)}
                    >
                        <Plus className='size-3.5' />
                        {t('playerProfile.notes.addNote')}
                    </Button>
                )}
            </div>

            {/* Create note form */}
            {showCreateForm && allowCreateNotes && (
                <form
                    onSubmit={handleCreateNote}
                    className='space-y-3 rounded-lg border border-border/80 bg-muted/20 p-3.5'
                >
                    <div className='space-y-1.5'>
                        <Textarea
                            value={newNoteText}
                            onChange={(e) => setNewNoteText(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                            placeholder={t('playerProfile.notes.placeholder')}
                            rows={3}
                            maxLength={MAX_NOTE_LENGTH}
                            className='resize-none text-xs'
                            autoFocus
                        />
                        <div className='flex justify-end text-[10px] text-muted-foreground tabular-nums'>
                            {t('playerProfile.notes.charCount', {
                                count: newNoteText.length,
                                max: MAX_NOTE_LENGTH,
                            })}
                        </div>
                    </div>

                    <div className='flex flex-wrap items-center justify-between gap-3'>
                        <div className='flex flex-wrap items-center gap-4'>
                            <div className='flex items-center gap-2'>
                                <Switch
                                    id='create-note-show-on-join'
                                    checked={newShowOnJoin}
                                    onCheckedChange={setNewShowOnJoin}
                                />
                                <Label htmlFor='create-note-show-on-join' className='cursor-pointer text-xs'>
                                    {t('playerProfile.notes.showOnJoin')}
                                </Label>
                            </div>

                            {allowAdminNotes && (
                                <div className='flex items-center gap-2'>
                                    <Switch
                                        id='create-note-admin-only'
                                        checked={newAdminOnly}
                                        onCheckedChange={setNewAdminOnly}
                                    />
                                    <Label htmlFor='create-note-admin-only' className='cursor-pointer text-xs'>
                                        {t('playerProfile.notes.adminOnly')}
                                    </Label>
                                </div>
                            )}
                        </div>

                        <div className='flex items-center gap-1.5'>
                            <Button
                                type='button'
                                size='xs'
                                variant='ghost'
                                onClick={() => setShowCreateForm(false)}
                                disabled={creating}
                            >
                                {t('playerProfile.notes.cancel')}
                            </Button>
                            <Button
                                type='submit'
                                size='xs'
                                disabled={creating || newNoteText.trim().length === 0}
                            >
                                {creating && <Loader2 className='size-3 animate-spin' />}
                                {t('playerProfile.notes.create')}
                            </Button>
                        </div>
                    </div>
                </form>
            )}

            {/* Notes list */}
            {loadingQuery ? (
                <div className='space-y-2'>
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton key={i} className='h-20 w-full rounded-lg' />
                    ))}
                </div>
            ) : displayedNotes.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border/80 bg-muted/15 py-8 text-center'>
                    <StickyNote className='size-5 text-muted-foreground/60' />
                    <p className='text-xs font-medium text-foreground'>{t('playerProfile.notes.emptyTitle')}</p>
                    <p className='text-[11px] text-muted-foreground'>{t('playerProfile.notes.emptyDesc')}</p>
                </div>
            ) : (
                <div className='space-y-2'>
                    {displayedNotes.map((note) => {
                        const isEditing = editingNoteId === note.id;
                        const allowEdit = canEditNote(note, currentUserUuid, hasPermission);
                        const allowDelete = canDeleteNote(note, currentUserUuid, hasPermission);
                        const authorName = note.createdBy?.username || note.createdByName || t('common.system');
                        const wasUpdated = note.updatedAt > 0 && note.updatedAt !== note.createdAt;

                        return (
                            <div
                                key={note.id}
                                className={`rounded-lg border p-3 text-xs transition-colors ${
                                    note.active
                                        ? 'border-border/70 bg-card/70'
                                        : 'border-border/40 bg-muted/20 opacity-75'
                                }`}
                            >
                                {isEditing ? (
                                    <div className='space-y-2.5'>
                                        <Textarea
                                            value={editText}
                                            onChange={(e) => setEditText(e.target.value.slice(0, MAX_NOTE_LENGTH))}
                                            rows={3}
                                            maxLength={MAX_NOTE_LENGTH}
                                            className='resize-none text-xs'
                                        />
                                        <div className='flex flex-wrap items-center justify-between gap-2'>
                                            <div className='flex flex-wrap items-center gap-3'>
                                                <div className='flex items-center gap-1.5'>
                                                    <Switch
                                                        id={`edit-active-${note.id}`}
                                                        checked={editActive}
                                                        onCheckedChange={setEditActive}
                                                    />
                                                    <Label
                                                        htmlFor={`edit-active-${note.id}`}
                                                        className='cursor-pointer text-[11px]'
                                                    >
                                                        {t('playerProfile.notes.activeLabel')}
                                                    </Label>
                                                </div>
                                                <div className='flex items-center gap-1.5'>
                                                    <Switch
                                                        id={`edit-join-${note.id}`}
                                                        checked={editShowOnJoin}
                                                        onCheckedChange={setEditShowOnJoin}
                                                    />
                                                    <Label
                                                        htmlFor={`edit-join-${note.id}`}
                                                        className='cursor-pointer text-[11px]'
                                                    >
                                                        {t('playerProfile.notes.showOnJoin')}
                                                    </Label>
                                                </div>
                                                {allowAdminNotes && (
                                                    <div className='flex items-center gap-1.5'>
                                                        <Switch
                                                            id={`edit-admin-${note.id}`}
                                                            checked={editAdminOnly}
                                                            onCheckedChange={setEditAdminOnly}
                                                        />
                                                        <Label
                                                            htmlFor={`edit-admin-${note.id}`}
                                                            className='cursor-pointer text-[11px]'
                                                        >
                                                            {t('playerProfile.notes.adminOnly')}
                                                        </Label>
                                                    </div>
                                                )}
                                            </div>
                                            <div className='flex items-center gap-1.5'>
                                                <Button
                                                    type='button'
                                                    size='xs'
                                                    variant='ghost'
                                                    onClick={() => setEditingNoteId(null)}
                                                    disabled={savingEdit}
                                                >
                                                    {t('playerProfile.notes.cancel')}
                                                </Button>
                                                <Button
                                                    type='button'
                                                    size='xs'
                                                    onClick={() => handleSaveEdit(note)}
                                                    disabled={savingEdit || editText.trim().length === 0}
                                                >
                                                    {savingEdit && <Loader2 className='size-3 animate-spin' />}
                                                    {t('playerProfile.notes.save')}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className='space-y-2'>
                                        <div className='flex items-start justify-between gap-2'>
                                            <p className='whitespace-pre-wrap break-words text-xs leading-relaxed text-foreground'>
                                                {note.note}
                                            </p>
                                            {(allowEdit || allowDelete) && (
                                                <div className='flex shrink-0 items-center gap-1'>
                                                    {allowEdit && (
                                                        <Button
                                                            type='button'
                                                            variant='ghost'
                                                            size='icon-xs'
                                                            onClick={() => startEditing(note)}
                                                            title={t('playerProfile.notes.editNote')}
                                                        >
                                                            <Edit3 className='size-3.5' />
                                                        </Button>
                                                    )}
                                                    {allowDelete && (
                                                        <Button
                                                            type='button'
                                                            variant='ghost'
                                                            size='icon-xs'
                                                            className='text-muted-foreground hover:text-destructive'
                                                            onClick={() => setNoteToDelete(note)}
                                                            title={t('playerProfile.notes.deleteNote')}
                                                        >
                                                            <Trash2 className='size-3.5' />
                                                        </Button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        <div className='flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                                            <div className='flex flex-wrap items-center gap-1.5'>
                                                <span className='font-medium text-foreground/80'>
                                                    {t('playerProfile.notes.createdBy', { author: authorName })}
                                                </span>
                                                {!note.active && (
                                                    <Badge variant='outline' className='h-4 px-1.5 text-[10px]'>
                                                        {t('playerProfile.notes.inactiveLabel')}
                                                    </Badge>
                                                )}
                                                {note.showOnJoin && (
                                                    <Badge
                                                        variant='outline'
                                                        className='h-4 gap-0.5 border-blue-500/40 bg-blue-500/10 px-1.5 text-[10px] text-blue-600 dark:text-blue-400'
                                                    >
                                                        <Bell className='size-2.5' />
                                                        {t('playerProfile.notes.showOnJoin')}
                                                    </Badge>
                                                )}
                                                {note.showOnlyToAdministrators && (
                                                    <Badge
                                                        variant='outline'
                                                        className='h-4 gap-0.5 border-amber-500/40 bg-amber-500/10 px-1.5 text-[10px] text-amber-600 dark:text-amber-400'
                                                    >
                                                        <ShieldAlert className='size-2.5' />
                                                        {t('playerProfile.notes.adminOnly')}
                                                    </Badge>
                                                )}
                                            </div>
                                            <div className='flex items-center gap-1.5 tabular-nums'>
                                                <span title={formatActionFullDate(note.createdAt)}>
                                                    <RelativeTime timestamp={normalizeTimestampMs(note.createdAt)} />
                                                </span>
                                                {wasUpdated && (
                                                    <span
                                                        className='text-[10px] italic'
                                                        title={formatActionFullDate(note.updatedAt)}
                                                    >
                                                        ({t('playerProfile.notes.updatedAt')})
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination when server-queried in page mode */}
            {notesPagination && notesPagination.totalPages > 1 && (
                <div className='flex items-center justify-end gap-2 pt-1 text-xs'>
                    <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        disabled={!notesPagination.hasPrevious || loadingQuery}
                        onClick={() => setNotesPage((p) => Math.max(1, p - 1))}
                    >
                        <ChevronLeft className='size-3.5' />
                    </Button>
                    <span className='text-muted-foreground tabular-nums'>
                        {notesPagination.page + 1} / {notesPagination.totalPages}
                    </span>
                    <Button
                        type='button'
                        variant='outline'
                        size='xs'
                        disabled={!notesPagination.hasNext || loadingQuery}
                        onClick={() => setNotesPage((p) => p + 1)}
                    >
                        <ChevronRight className='size-3.5' />
                    </Button>
                </div>
            )}

            {/* Delete confirmation dialog */}
            <Dialog
                open={Boolean(noteToDelete)}
                onOpenChange={(open) => {
                    if (!open && !deleting) setNoteToDelete(null);
                }}
            >
                <DialogContent className='max-w-md'>
                    <DialogHeader>
                        <DialogTitle>
                            {t('playerProfile.notes.deleteConfirmTitle', { id: noteToDelete?.id ?? '' })}
                        </DialogTitle>
                        <DialogDescription>{t('playerProfile.notes.deleteConfirmDesc')}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={() => setNoteToDelete(null)}
                            disabled={deleting}
                        >
                            {t('playerProfile.notes.cancel')}
                        </Button>
                        <Button
                            type='button'
                            variant='destructive'
                            size='sm'
                            onClick={handleConfirmDelete}
                            disabled={deleting}
                        >
                            {deleting && <Loader2 className='size-3.5 animate-spin' />}
                            {t('playerProfile.notes.confirmDelete')}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
};
