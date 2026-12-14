import { cookies, headers } from "next/headers";

import { AccountMenu } from "@/components/shell/account-menu";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { CommandMenu } from "@/components/shell/command-menu";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { requireSignedIn } from "@/lib/auth/require-signed-in";

const APP_NAME = "My Project";

/**
 * The shell every signed-in screen sits in: sidebar, breadcrumb, command menu, theme. Screens go in this
 * route group, so `app/(app)/invoices/page.tsx` is served at /invoices inside the shell.
 *
 * Only signed-in people see it: anyone else goes to sign-in and comes back here after.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSignedIn((await headers()).get("x-pathname") ?? "/states");
  // Render the sidebar the way the user left it, so it doesn't open and then snap shut on load.
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring"
      >
        Skip to main content
      </a>
      <AppSidebar appName={APP_NAME} />
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
          <Breadcrumbs />
          <div className="ml-auto flex items-center gap-1">
            <CommandMenu />
            <ThemeToggle />
            <AccountMenu email={session.mode === "signed-in" ? (session.user.email ?? null) : null} />
          </div>
        </header>
        {session.mode === "demo" && (
          <p role="status" className="border-b bg-muted px-4 py-2 text-sm text-muted-foreground">
            Demo mode: sign-in is off until Supabase is configured in <code className="font-mono">.env.local</code>.
            A production build won&apos;t serve these screens until it is.
          </p>
        )}
        <div id="content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
