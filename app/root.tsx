import { Links, Meta, Outlet, Scripts, ScrollRestoration, isRouteErrorResponse } from 'react-router';

import type { Route } from './+types/root';
import './app.css';

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang='en' suppressHydrationWarning>
            <head>
                <meta charSet='utf-8' />
                <meta name='viewport' content='width=device-width, initial-scale=1' />
                <meta name='color-scheme' content='light dark' />
                <link rel='shortcut icon' href='/favicon.svg' type='image/svg+xml' />
                <script src='/env-config.js' />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{var t=localStorage.getItem('color-scheme');var m=document.querySelector('meta[name="color-scheme"]');if(t==='light'||t==='dark'){if(m)m.content=t;document.documentElement.classList.toggle('dark',t==='dark');}else{if(m)m.content='light dark';document.documentElement.classList.toggle('dark',window.matchMedia('(prefers-color-scheme: dark)').matches);}}catch(e){}})();`,
                    }}
                />
                <Meta />
                <Links />
                <script
                    dangerouslySetInnerHTML={{
                        __html: `(function(){try{if(window.location.hostname&&window.location.hostname!=='staff.nookure.com'){var r=document.querySelector('meta[name="robots"]');if(!r){r=document.createElement('meta');r.name='robots';document.head.appendChild(r);}r.content='noindex, nofollow';}}catch(e){}})();`,
                    }}
                />
            </head>
            <body>
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export default function App() {
    return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    let message = 'Oops!';
    let details = 'An unexpected error occurred.';
    let stack: string | undefined;

    if (isRouteErrorResponse(error)) {
        message = error.status === 404 ? '404' : 'Error';
        details = error.status === 404 ? 'The requested page could not be found.' : error.statusText || details;
    } else if (import.meta.env.DEV && error && error instanceof Error) {
        details = error.message;
        stack = error.stack;
    }

    return (
        <main className='container mx-auto p-4 pt-16'>
            <h1>{message}</h1>
            <p>{details}</p>
            {stack && (
                <pre className='w-full overflow-x-auto p-4'>
                    <code>{stack}</code>
                </pre>
            )}
        </main>
    );
}
