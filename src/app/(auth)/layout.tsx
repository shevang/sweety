import Image from "next/image";
import logo from "@/assets/logo-white.png";
import { ThemeToggle } from "@/components/application/theme/theme-toggle";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <aside className="relative flex flex-col justify-center gap-8 bg-brand-panel px-6 py-8 text-white sm:px-14 lg:py-32">
        <Image
          src={logo}
          alt="Sweety"
          loading="eager"
          className="h-[43px] w-auto self-start lg:absolute lg:left-14 lg:top-14"
        />
        <div>
          <p className="max-w-[540px] text-balance text-[32px] font-semibold leading-[1.12] tracking-[-0.035em] lg:text-[36px] min-[73.75rem]:text-[44px] xl:text-[48px]">
            Track and manage your blood glucose, daily.
          </p>
          <p className="mt-5 max-w-[380px] text-pretty text-base leading-relaxed tracking-[-0.01em] text-white/90 lg:mt-6 lg:text-[17px]">
            Record up to four readings a day and view your monthly reports.
          </p>
        </div>
      </aside>
      <main className="relative flex items-start justify-center px-6 py-12 lg:items-center">
        <ThemeToggle collapsed className="absolute end-4 top-4" />
        <div className="w-full max-w-[358px]">{children}</div>
      </main>
    </div>
  );
}
