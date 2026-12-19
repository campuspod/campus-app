import { getBrand } from "@/lib/server/settings";
import { llmsText } from "@/lib/shared/seo";

export const revalidate = 3600;

export async function GET() {
  const { wordmark } = await getBrand();
  return new Response(llmsText(wordmark), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
