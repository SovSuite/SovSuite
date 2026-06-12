import {
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { RootLayout } from "./routes/__root";
import { WorkspaceLayout } from "./routes/_workspace";
import AdminPage from "./routes/admin";
import GuestCallPage from "./routes/call";
import { DashboardPage } from "./routes/index";
import { LandingPage } from "./routes/landing";
import { LoginPage } from "./routes/login";
import MessagingPage from "./routes/messaging";
import MigrationPage from "./routes/migration";
import PlatformAdminPage from "./routes/platform-admin";

const rootRoute = createRootRoute({
  component: RootLayout,
});

// Landing page at root — public, no sidebar
const landingRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: LandingPage,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
});

const callRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/call/$tokenId",
  component: GuestCallPage,
});

// Pathless layout route — groups all authenticated workspace pages
const workspaceLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "_workspace",
  component: WorkspaceLayout,
});

const dashboardRoute = createRoute({
  getParentRoute: () => workspaceLayoutRoute,
  path: "/dashboard",
  component: DashboardPage,
});

const messagingRoute = createRoute({
  getParentRoute: () => workspaceLayoutRoute,
  path: "/messaging",
  component: MessagingPage,
});

const adminRoute = createRoute({
  getParentRoute: () => workspaceLayoutRoute,
  path: "/admin",
  component: AdminPage,
});

const migrationRoute = createRoute({
  getParentRoute: () => workspaceLayoutRoute,
  path: "/migration",
  component: MigrationPage,
});

const platformAdminRoute = createRoute({
  getParentRoute: () => workspaceLayoutRoute,
  path: "/platform-admin",
  component: PlatformAdminPage,
});

workspaceLayoutRoute.addChildren([
  dashboardRoute,
  messagingRoute,
  adminRoute,
  migrationRoute,
  platformAdminRoute,
]);

const routeTree = rootRoute.addChildren([
  landingRoute,
  loginRoute,
  workspaceLayoutRoute,
  callRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
