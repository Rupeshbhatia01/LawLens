import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export function chunkLegalText(
  text: string,
  chunkSize = 900,
  overlap = 150
): string[] {
  const cleaned = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (!cleaned) return [];

  const chunks: string[] = [];
  let start = 0;

  while (start < cleaned.length) {
    const end = Math.min(start + chunkSize, cleaned.length);
    const slice = cleaned.slice(start, end).trim();
    if (slice) chunks.push(slice);
    if (end >= cleaned.length) break;
    start = Math.max(0, end - overlap);
  }

  return chunks;
}

export async function embedLegalChunk(text: string): Promise<number[]> {
  const embedModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
  const res = await embedModel.embedContent(text);
  return res.embedding.values;
}
