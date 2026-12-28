import { requireProfile } from '@/lib/auth';
import { AppHeader, MobileBottomNav } from '@/components/layout/Navigation';
import { InlineAlert } from '@/components/ui/States';

export default async function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireProfile();

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <AppHeader
        unreadCount={ctx.unreadNotifications}
        isAdmin={ctx.isAdmin}
      />

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 md:pb-12">
        {ctx.profile.is_suspended && (
          <div className="mb-6">
            <InlineAlert
              variant="error"
              message="Aapka account admin ne temporarily suspend kar diya hai. Aap naye events post ya join requests nahi bhej sakte."
            />
          </div>
        )}
        {children}
      </main>

      <MobileBottomNav />
    </div>
  );
}
