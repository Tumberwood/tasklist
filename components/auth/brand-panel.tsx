import { Logo } from "@/components/layout/logo";

const points = [
  {
    title: "Task & ticketing",
    detail: "Nomor task otomatis, status jelas, riwayat rapi.",
  },
  {
    title: "Diskusi per task",
    detail: "Chat, mention, lampiran, dan read receipt dalam satu tempat.",
  },
  {
    title: "Kontrol akses",
    detail: "Role dan permission yang bisa disesuaikan dengan tim.",
  },
];

export function AuthBrandPanel() {
  return (
    <aside className="hidden border-r border-white/[0.08] bg-sidebar text-white lg:flex lg:flex-col">
      <div className="flex h-full flex-col px-12 py-10 xl:px-16 xl:py-12">
        <div className="flex items-center gap-3">
          <Logo size={36} />
          <div>
            <p className="text-[17px] font-semibold tracking-[-0.01em] text-white">TaskHub</p>
            <p className="mt-0.5 text-[11px] tracking-[0.18em] text-white/45 uppercase">Workspace</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[500px] py-16">
          <h2 className="text-[40px] font-semibold leading-[1.12] tracking-[-0.03em] text-balance text-white xl:text-[44px]">
            Kerja tim yang rapi, dari task sampai selesai.
          </h2>
          <p className="mt-5 max-w-[420px] text-[15px] leading-7 text-white/62">
            Pantau tugas, tanggung jawab, dan percakapan tim dalam satu workspace yang tenang dan
            terstruktur.
          </p>

          <dl className="mt-12 space-y-5">
            {points.map((point) => (
              <div key={point.title} className="border-t border-white/[0.1] pt-4">
                <dt className="text-[14px] font-medium text-white/92">{point.title}</dt>
                <dd className="mt-1 text-[13px] leading-6 text-white/52">{point.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-[12px] text-white/35">© {new Date().getFullYear()} TaskHub</p>
      </div>
    </aside>
  );
}
