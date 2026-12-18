'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { PrimaryButton } from '@/components/ui/button';

export function ResetPasswordForm({ email }: { email: string }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 12) {
      setErrorMsg('Password baru minimal 12 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.message ?? 'Gagal menyimpan password baru.');
        return;
      }

      const redirectTo = (json.data?.redirectTo as string) || '/mekraf';
      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMsg('Koneksi bermasalah. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="rounded-[12px] bg-[var(--surface-muted)] px-3.5 py-2.5 text-[13px] text-[var(--text)]">
        Akun: <span className="font-semibold">{email}</span>
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[13px] border border-[#9B292B]/25 bg-[#FCE7E7] px-4 py-3 text-[13px] font-medium text-[#9B292B]"
        >
          {errorMsg}
        </div>
      )}

      <div>
        <label
          htmlFor="reset-password-new"
          className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
        >
          Password Baru (min. 12 karakter)
        </label>
        <div className="relative">
          <input
            id="reset-password-new"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={12}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 12 karakter"
            className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] pl-3.5 pr-11 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 grid size-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            {showPassword ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
          </button>
        </div>
      </div>

      <div>
        <label
          htmlFor="reset-password-confirm"
          className="mb-1.5 block text-[13px] font-medium text-[var(--text)]"
        >
          Konfirmasi Password Baru
        </label>
        <input
          id="reset-password-confirm"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          minLength={12}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Ulangi password baru"
          className="min-h-11 w-full rounded-[var(--radius-control)] border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3.5 text-[16px] sm:text-[14px] text-[var(--text)] focus:border-[var(--brand)] focus:outline-none"
        />
      </div>

      <PrimaryButton
        type="submit"
        loading={submitting}
        icon={<KeyRound size={16} />}
        className="w-full"
      >
        Simpan Password Baru
      </PrimaryButton>
    </form>
  );
}
