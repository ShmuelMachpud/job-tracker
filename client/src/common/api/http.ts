/** כל הפניות לשרת עוברות כאן. 401 = לא מחובר, ולכן עוברים לדף ההתחברות. */
export async function http<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  if (response.status === 401) {
    window.location.href = "/auth/login";
    return new Promise<T>(() => {}); // הדף עובר, אין מה להחזיר
  }
  if (!response.ok) {
    throw new Error(`השרת החזיר ${response.status}`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
