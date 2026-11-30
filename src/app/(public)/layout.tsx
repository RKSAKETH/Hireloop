import { SiteHeader } from "@/components/layout/site-header";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <footer className="text-muted-foreground border-t py-6 text-center text-sm">
        HireLoop is a demo project. Use sample data only.
      </footer>
    </>
  );
}
