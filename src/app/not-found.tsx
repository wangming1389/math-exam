import Link from "next/link";
import { Logo } from "@/shared/components/logo";
export default function NotFound() {
  return (
    <main id="main" className="error-page">
      <Logo />
      <span className="eyebrow">404</span>
      <h1>Trang này không còn ở đây</h1>
      <p>Hãy quay lại góc luyện tập để chọn một đề mới.</p>
      <Link href="/" className="button button-primary">
        Về trang chủ
      </Link>
    </main>
  );
}
