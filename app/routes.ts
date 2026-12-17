import { type RouteConfig, index, layout, route } from '@react-router/dev/routes';

export default [
    index('routes/home.tsx'),
    route('builtbybit', 'routes/builtbybit.tsx'),
    layout('routes/layouts/EditorLayout.tsx', [
        route('editor/:roomId', 'routes/editor/dashboard.tsx'),
        route('editor/:roomId/actions', 'routes/editor/actions.tsx'),
        route('editor/:roomId/chat', 'routes/editor/chat.tsx'),
        route('editor/:roomId/players', 'routes/editor/players.tsx'),
        route('editor/:roomId/players/:playerId', 'routes/editor/player-detail.tsx'),
        route('editor/:roomId/punishments', 'routes/editor/punishments.tsx'),
        route('editor/:roomId/punishments/:punishmentId', 'routes/editor/punishment-detail.tsx'),
        route('editor/:roomId/statistics', 'routes/editor/statistics.tsx'),
        route('editor/:roomId/statistics/players', 'routes/editor/statistics-players.tsx'),
        route('editor/:roomId/statistics/moderation', 'routes/editor/statistics-moderation.tsx'),
    ]),
] satisfies RouteConfig;
