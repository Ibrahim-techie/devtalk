export async function submitRequest(url: string, method: string, data?: FormData | Record<string, unknown>) {
  const isForm = data instanceof FormData;
  const response = await fetch(url, {
    method,
    headers: data && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: isForm ? data : data && JSON.stringify(data),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || "The request failed. Please try again.");
  return result;
}

export function requiredContent(html: string) {
  if (html.length > 100_000) return "Keep the content under 100,000 characters.";
  const plainText = new DOMParser().parseFromString(html, "text/html").body.textContent;
  return Boolean(plainText?.trim()) || "Enter some details before posting.";
}
