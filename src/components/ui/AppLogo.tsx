import { CurrencyCircleDollarIcon } from "@phosphor-icons/react/ssr";

/** Logo ứng dụng; cùng hình với favicon ở `src/app/icon.svg`. Dùng bản `ssr` nên chạy được ở cả server và client. */
export function AppLogo({ size = 24, className }: { size?: number; className?: string }) {
  return <CurrencyCircleDollarIcon size={size} weight="fill" className={className} aria-hidden="true" />;
}
