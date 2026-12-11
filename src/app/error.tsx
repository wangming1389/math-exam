"use client";
import { Button } from "@/shared/components/ui";
import { Logo } from "@/shared/components/logo";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main" className="error-page">
      <Logo />
      <h1>Kết nối đang gián đoạn</h1>
      <p>Chưa thể tải dữ liệu lúc này. Bạn thử lại sau ít giây nhé.</p>
      <Button onClick={reset}>Thử lại</Button>
    </main>
  );
}
