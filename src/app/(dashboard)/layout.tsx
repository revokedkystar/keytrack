import { ExportLink } from "@/components/shell/ExportLink";
import { ShellProvider } from "@/components/shell/ShellContext";
import { Sidebar } from "@/components/shell/Sidebar";
import { TabBar } from "@/components/shell/TabBar";
import { ThemeToggle } from "@/components/shell/ThemeToggle";
import { Toolbar } from "@/components/shell/Toolbar";

/** Static shell: sidebar and toolbar (desktop), tab bar (mobile). */
export default function DashboardLayout({ children }: LayoutProps<"/">): React.ReactElement {
  return (
    <ShellProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-control bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <Sidebar
        footer={
          <>
            <ThemeToggle />
            <ExportLink />
          </>
        }
      />
      <div className="min-h-dvh md:pl-sidebar">
        <Toolbar footer={<ExportLink />} />
        <main id="main" className="mx-auto w-full max-w-content px-safe pb-tabbar md:pb-16">
          {children}
        </main>
      </div>
      <TabBar />
    </ShellProvider>
  );
}
