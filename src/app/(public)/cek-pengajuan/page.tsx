import { OrderLookup } from '@/components/orders/order-lookup';

export default function CekPengajuanPage() {
  return (
    <div className="space-y-5">
      <h1 className="font-editorial text-[24px] sm:text-[28px] font-semibold leading-tight text-[var(--text)]">
        Cek Pengajuan dan Hasil
      </h1>
      <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-6 shadow-[var(--shadow-card)]">
        <OrderLookup />
      </section>
    </div>
  );
}
