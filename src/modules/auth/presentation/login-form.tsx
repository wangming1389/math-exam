"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { Button, Notice } from "@/shared/components/ui";
import { api, errorMessage } from "@/shared/lib/api";

export function LoginForm() {
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      router.push("/admin");
      router.refresh();
    } catch (error) {
      setError(errorMessage(error));
      setLoading(false);
    }
  }
  return (
    <div className="login-card">
      <span className="login-icon">
        <LockKeyhole size={24} />
      </span>
      <h1>Đăng nhập quản trị</h1>
      <p>Quản lý đề, xem kết quả và chấm phần tự luận.</p>
      <form className="form-stack" onSubmit={submit}>
        <label>
          Tên đăng nhập
          <input
            name="username"
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
            required
            maxLength={100}
            disabled={loading}
          />
        </label>
        <label>
          Mật khẩu
          <span className="password-field">
            <input
              name="password"
              type={visible ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              required
              maxLength={200}
              disabled={loading}
            />
            <button
              type="button"
              className="icon-button"
              onClick={() => setVisible(!visible)}
              aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </span>
        </label>
        {error && <Notice error>{error}</Notice>}
        <Button className="full-width" type="submit" loading={loading}>
          Đăng nhập <ArrowRight size={17} />
        </Button>
      </form>
      <span className="login-footnote">Dành riêng cho quản trị viên và giáo viên.</span>
    </div>
  );
}
