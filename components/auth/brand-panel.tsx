import { Logo } from "@/components/layout/logo";

export function AuthBrandPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-sidebar text-white lg:flex lg:w-[46%] lg:flex-col lg:justify-between">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,.35),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(139,92,246,.25),transparent_50%)]" />
      <div className="absolute inset-0 bg-dots opacity-40" />

      <div className="relative p-10">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <div>
            <p className="text-lg font-semibold tracking-tight">TaskHub</p>
            <p className="text-[10px] uppercase tracking-[0.22em] text-sidebar-muted">Collaboration workspace</p>
          </div>
        </div>
      </div>

      <div className="relative px-10 pb-12">
        <h1 className="max-w-md text-balance text-[34px] font-semibold leading-[1.15] tracking-tight">
          Satu ruang kerja untuk task, tim, dan percakapan.
        </h1>
        <p className="mt-4 max-w-sm text-sm leading-relaxed text-sidebar-foreground/70">
          Kelola pekerjaan dengan alur yang jelas, diskusikan setiap task secara real-time, dan pantau
          progres tim tanpa berpindah aplikasi.
        </p>

        <div className="mt-10 grid max-w-md grid-cols-2 gap-3">
          {[
            ["Task & ticketing", "Nomor transaksi otomatis"],
            ["Chat per task", "Read receipt & reaction"],
            ["RBAC dinamis", "Role dan permission"],
            ["Webhook & PWA", "Integrasi dan mobile"],
          ].map(([title, subtitle]) => (
            <div key={title} className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <p className="text-[12.5px] font-medium text-white">{title}</p>
              <p className="mt-0.5 text-[11px] text-sidebar-muted">{subtitle}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative border-t border-white/[0.06] px-10 py-5 text-[11px] text-sidebar-muted">
        © {new Date().getFullYear()} TaskHub. Dibangun untuk tim yang bergerak cepat.
      </div>
    </div>
  );
}
