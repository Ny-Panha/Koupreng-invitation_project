import RouteLoadingSkeleton from "@/shared/ui/RouteLoadingSkeleton";
import RouteErrorBoundary from "@/shared/ui/RouteErrorBoundary";
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

import NotFoundPage from "../pages/marketing/NotFoundPage";
import { authRoutes } from "./routes/authRoutes";
import { builderRoutes } from "./routes/builderRoutes";
import { hostRoutes } from "./routes/hostRoutes";
import { marketingRoutes } from "./routes/marketingRoutes";
const TelegramPage = lazy(() => import('../features/telegram/TelegramPage'));

export default function AppRouter() {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<RouteLoadingSkeleton />}>
        <Routes>
          <Route path="/telegram" element={<TelegramPage />} />
          {builderRoutes()}
          {marketingRoutes()}
          {authRoutes()}
          {hostRoutes()}

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </RouteErrorBoundary>
  );
}
