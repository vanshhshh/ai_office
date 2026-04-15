import type { Metadata } from 'next';
import { AuthClient } from '../../components/auth/auth-client';

export const metadata: Metadata = {
  title: 'Get Started'
};

export default async function AuthPage({
  searchParams
}: {
  searchParams?: Promise<{ mode?: string }>;
}): Promise<JSX.Element> {
  const params = (await searchParams) ?? {};
  const mode = params.mode === 'login' ? 'login' : 'signup';

  return (
    <main className="min-h-screen">
      <div className="control-shell flex min-h-screen items-center justify-center py-12">
        <AuthClient initialMode={mode} />
      </div>
    </main>
  );
}
