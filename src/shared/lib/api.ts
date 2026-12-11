export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    headers: {
      ...(options?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...options?.headers,
    },
  });
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(data.error ?? "Có lỗi xảy ra. Vui lòng thử lại.", response.status);
  return data as T;
}
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Không thể kết nối. Vui lòng thử lại.";
