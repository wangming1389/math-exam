"use client";
import { Button, Logo } from "@/shared/components/ui";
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
