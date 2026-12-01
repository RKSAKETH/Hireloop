import { Logo } from "@/components/layout/logo";
import { NavLink } from "@/components/layout/nav-link";
import { SignOutButton } from "@/components/layout/sign-out-button";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UnreadProvider } from "@/components/layout/unread-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export type NavItem = { href: string; label: string; exact?: boolean; showUnread?: boolean };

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
      <header className="bg-background/90 sticky top-0 z-40 border-b backdrop-blur">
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
          {/* Scrolls sideways on narrow screens instead of hiding behind a menu. */}
          <nav aria-label="Main" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-2">
            {items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                exact={item.exact}
                showUnread={item.showUnread}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 has-data-wide:max-w-[100rem] sm:py-8"
      >
        {children}
      </main>
    </UnreadProvider>
  );
}
