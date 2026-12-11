import { cookies } from "next/headers";

import { AppSidebar } from "@/components/shell/app-sidebar";
import { Breadcrumbs } from "@/components/shell/breadcrumbs";
import { CommandMenu } from "@/components/shell/command-menu";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

const APP_NAME = "My Project";

/**
 * The shell every signed-in screen sits in: sidebar, breadcrumb, command menu, theme. Screens go in this
 * route group, so `app/(app)/invoices/page.tsx` is served at /invoices inside the shell.
 *
 * Not yet a protected layout: the auth shell adds the signed-out redirect here.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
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
          </div>
        </header>
        <div id="content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
