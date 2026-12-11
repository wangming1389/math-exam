import Link from "next/link";
import Image from "next/image";
import { BRAND } from "@/shared/lib/brand";

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label={`${BRAND.name} — Trang chủ`}>
      <span className="logo-symbol">
        <Image src={BRAND.icon} alt="" width={32} height={32} unoptimized />
      </span>
      <span className="logo-label">{BRAND.name}</span>
    </Link>
  );
}
