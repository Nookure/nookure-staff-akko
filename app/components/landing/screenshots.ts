import type { TranslationKey } from '@/i18n/i18n';

export type ScreenshotFrameType = 'browser' | 'minecraft';

export interface ScreenshotSlot {
    id: string;
    /**
     * Set this to a path under `public/landing/` (e.g. '/landing/editor-dashboard.png')
     * once the real screenshot is ready. Leave `null` to display the designed placeholder.
     */
    src: string | null;
    labelKey: TranslationKey;
    hintKey: TranslationKey;
    recommendedSize: string;
    frame: ScreenshotFrameType;
    browserUrl?: string;
}

export const SCREENSHOT_SLOTS = {
    editorDashboard: {
        id: 'editor-dashboard',
        src: '/landing/editor-dashboard.png',
        labelKey: 'landing.screenshots.editorDashboardLabel',
        hintKey: 'landing.screenshots.editorDashboardHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'browser',
        browserUrl: 'staff.nookure.com/editor/live-session',
    },
    editorPunishments: {
        id: 'editor-punishments',
        src: '/landing/editor-punishments.png',
        labelKey: 'landing.screenshots.editorPunishmentsLabel',
        hintKey: 'landing.screenshots.editorPunishmentsHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'browser',
        browserUrl: 'staff.nookure.com/editor/live-session/punishments',
    },
    editorPlayers: {
        id: 'editor-players',
        src: '/landing/editor-players.png',
        labelKey: 'landing.screenshots.editorPlayersLabel',
        hintKey: 'landing.screenshots.editorPlayersHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'browser',
        browserUrl: 'staff.nookure.com/editor/live-session/players',
    },
    editorActions: {
        id: 'editor-actions',
        src: '/landing/actions.png',
        labelKey: 'landing.screenshots.editorActionsLabel',
        hintKey: 'landing.screenshots.editorActionsHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'browser',
        browserUrl: 'staff.nookure.com/editor/live-session/actions',
    },
    editorStatistics: {
        id: 'editor-statistics',
        src: '/landing/activity.png',
        labelKey: 'landing.screenshots.editorStatisticsLabel',
        hintKey: 'landing.screenshots.editorStatisticsHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'browser',
        browserUrl: 'staff.nookure.com/editor/live-session/statistics',
    },
    ingameStaffMode: {
        id: 'ingame-staff-mode',
        src: '/landing/ingame-staff-mode.png',
        labelKey: 'landing.screenshots.ingameStaffModeLabel',
        hintKey: 'landing.screenshots.ingameStaffModeHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'minecraft',
    },
    ingamePlayerActions: {
        id: 'ingame-player-actions',
        src: '/landing/ingame-player-notes.png',
        labelKey: 'landing.screenshots.ingamePlayerActionsLabel',
        hintKey: 'landing.screenshots.ingamePlayerActionsHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'minecraft',
    },
    ingamePunishGui: {
        id: 'ingame-punish-gui',
        src: '/landing/ingame-punish-gui.png',
        labelKey: 'landing.screenshots.ingamePunishGuiLabel',
        hintKey: 'landing.screenshots.ingamePunishGuiHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'minecraft',
    },
    ingameRollbackGui: {
        id: 'ingame-rollback-gui',
        src: '/landing/ingame-rollback-gui.png',
        labelKey: 'landing.screenshots.ingameRollbackGuiLabel',
        hintKey: 'landing.screenshots.ingameRollbackGuiHint',
        recommendedSize: '1600 × 900 (16:9)',
        frame: 'minecraft',
    },
} as const satisfies Record<string, ScreenshotSlot>;

export type ScreenshotSlotKey = keyof typeof SCREENSHOT_SLOTS;
