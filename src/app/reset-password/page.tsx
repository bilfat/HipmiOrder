import { redirect } from 'next/navigation';
import { getOptionalAdmin } from '@/server/auth/guards';
import { PublicShell } from '@/components/layout/public-shell';
import { ResetPasswordForm } from '@/components/forms/reset-password-form';

export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage() {
  const admin = await getOptionalAdmin();
  if (!admin) {
    redirect('/login?error=link_invalid');
  }

  return (
    <PublicShell
      initialUser={{
        id: admin.id,
        email: admin.email,
        nama: admin.nama,
        role: admin.role,
      }}
    >
      <div className="flex flex-1 items-center justify-center py-4 sm:py-8">
        <section className="w-full max-w-[440px] rounded-[26px] border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 shadow-[var(--shadow-card)]">
          <h1 className="font-editorial text-[19px] sm:text-[22px] font-semibold leading-tight text-[var(--text)]">
            Atur Password Admin
          </h1>
          <p className="mt-1 mb-5 text-[12px] sm:text-[13px] text-[var(--muted)]">
            Tetapkan password baru untuk akun admin kamu.
          </p>
          <ResetPasswordForm email={admin.email} />
        </section>
      </div>
    </PublicShell>
  );
}
