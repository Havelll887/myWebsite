import { lazy, Suspense } from 'react';
import { Navigate, useRoutes } from 'react-router-dom';
import { RouteObject } from "./interface";

// BackCanvas preloads the moon at module evaluation. Keep that code out of the bay.
const Classic = lazy(() => import('@/views/indexPage').then(({IndexPage}) => ({default: IndexPage})));
const Bay = lazy(() => import('@/views/bay'));

export const routerArray: RouteObject[] = [];

export const rootRouter: RouteObject[] = [
    { path: '/', element: <Navigate to="/bay" replace /> },
    { path: '/classic', element: <Classic /> },
    { path: '/bay', element: <Bay /> },
    {
        path: "*",
        element: <Navigate to="/" replace />
    }
]
const Router = () => {
    const routes = useRoutes(rootRouter);
    return <Suspense fallback={<div role="status">加载中…</div>}>{routes}</Suspense>;
};


export default Router;
