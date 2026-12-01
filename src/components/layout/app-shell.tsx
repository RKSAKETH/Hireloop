import { Logo } from "@/components/layout/logo";
import { NavLink } from "@/components/layout/nav-link";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UnreadProvider } from "@/components/layout/unread-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export type NavItem = {
  href: string;
  label: string;
  /** Used in the bottom bar on phones, where there is little room. */
  shortLabel: string;
  icon: React.ReactNode;
  exact?: boolean;
  showUnread?: boolean;
};

export function AppShell({
  home,
  items,
  user,
  unread,
  children,
}: {
  home: string;
  items: NavItem[];
  user: { name: string; avatarUrl: string | null };
  unread: number;
  children: React.ReactNode;
}) {
  return (
    <UnreadProvider initial={unread}>
      {/* No blur on phones: it would trap the fixed bottom bar inside the header. */}
      <header className="bg-background md:bg-background/90 sticky top-0 z-40 border-b md:backdrop-blur">
        {/* Lines up with the page below when that page uses the full width. */}
        <div className="mx-auto w-full max-w-6xl px-4 [body:has([data-wide])_&]:max-w-[100rem]">
          <div className="flex h-14 items-center justify-between gap-2">
            <Logo href={home} />
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <Avatar className="size-8">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                <AvatarFallback>{user.name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="hidden max-w-40 truncate text-sm md:inline">{user.name}</span>
              <SignOutButton />
            </div>
          </div>
          {/* A bottom bar on phones, within thumb reach; a row of tabs otherwise. */}
          <nav
            aria-label="Main"
            className="bg-card fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t pb-[env(safe-area-inset-bottom)] md:static md:-mx-1 md:flex md:gap-1 md:border-t-0 md:bg-transparent md:px-1 md:pb-2"
          >
            {items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                exact={item.exact}
                showUnread={item.showUnread}
              >
                <span className="md:hidden" aria-hidden>
                  {item.icon}
                </span>
                <span className="md:hidden">{item.shortLabel}</span>
                <span className="hidden md:inline">{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 has-data-wide:max-w-[100rem] sm:pt-8 md:pb-8"
      >
        {children}
      </main>
    </UnreadProvider>
  );
}
