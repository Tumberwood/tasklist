import { AuthBrandPanel } from "@/components/auth/brand-panel";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F7F7F5] text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <AuthBrandPanel />
        <div className="flex min-h-screen flex-col px-6 py-8 sm:px-10 lg:px-14 xl:px-20">
          <div className="flex items-center justify-between gap-4 text-[12px] text-muted-foreground">
            <span className="font-medium tracking-[0.02em] text-foreground/70 lg:hidden">TaskHub</span>
            <span className="hidden sm:block lg:ml-auto">Masuk untuk melanjutkan ke workspace</span>
          </div>
          <div className="flex flex-1 items-center py-10 sm:py-14">
            <div className="w-full max-w-[440px]">{children}</div>
          </div>
          <p className="text-[12px] text-muted-foreground lg:hidden">
            © {new Date().getFullYear()} TaskHub
          </p>
        </div>
      </div>
    </div>
  );
}
