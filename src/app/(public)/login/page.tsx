import { redirect } from 'next/navigation';
import Image from 'next/image';
import { ROLE_DEFAULT_ROUTES } from '@/lib/constants';
import { getOptionalAdmin } from '@/server/auth/guards';
import { LoginForm } from '@/components/forms/login-form';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const admin = await getOptionalAdmin();
  if (admin) {
    redirect(ROLE_DEFAULT_ROUTES[admin.role]);
  }

  const { error } = await searchParams;
  const initialError =
    error === 'inactive'
      ? 'Akun admin tidak aktif. Hubungi Super Admin.'
      : error === 'link_invalid'
        ? 'Tautan setel ulang password tidak valid atau sudah kedaluwarsa.'
        : null;

  return (
    <div className="flex flex-1 items-center justify-center py-4 sm:py-8">
      <section className="w-full max-w-[440px] rounded-[26px] border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 shadow-[var(--shadow-card)]">
        <div className="mb-5 flex items-center gap-3">
          <Image
            src="/brand/logo_arthakarsa.png"
            alt="Logo ARTHAKARSA"
            width={40}
            height={40}
            className="size-10 object-contain"
          />
          <div>
            <h1 className="font-editorial text-[19px] sm:text-[22px] font-semibold leading-tight text-[var(--text)]">
              Masuk Admin
            </h1>
            <p className="text-[12px] sm:text-[12.5px] text-[var(--muted)]">
              Masuk menggunakan akun HIPMI Central yang memiliki akses admin.
            </p>
          </div>
        </div>
        <LoginForm initialError={initialError} />
      </section>
    </div>
  );
}
