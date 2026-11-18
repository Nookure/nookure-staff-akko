import { type RouteConfig, index, layout, route } from '@react-router/dev/routes';

export default [
    index('routes/home.tsx'),
    layout('routes/layouts/EditorLayout.tsx', [route('editor/:roomId', 'routes/editor/dashboard.tsx')]),
] satisfies RouteConfig;
