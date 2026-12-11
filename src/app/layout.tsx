import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { THEME_BOOTSTRAP } from "@/shared/lib/theme-config";
import { BRAND } from "@/shared/lib/brand";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

export const metadata: Metadata = {
  applicationName: BRAND.name,
  title: { default: `Đề kiểm tra | ${BRAND.name}`, template: `%s | ${BRAND.name}` },
  description: "Làm đề kiểm tra Toán 9. Tự lưu bài làm và chấm điểm phần khách quan ngay khi nộp.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.className} ${beVietnamPro.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <a href="#main" className="skip-link">
          Đến nội dung chính
        </a>
        {children}
      </body>
    </html>
  );
}
