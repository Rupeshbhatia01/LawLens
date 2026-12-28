import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { createClient } from "@/lib/supabase/server";
import {
  LAWLENS_SYSTEM_PROMPT,
  REFUSAL_MESSAGE,
  isLikelyPromptInjection,
} from "@/lib/legal-guard";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Unauthorized. Please sign in." },
        { status: 401 }
      );
    }

    const { message } = await req.json();
    if (!message || typeof message !== "string" || message.length > 4000) {
      return NextResponse.json({ error: "Invalid message input." }, { status: 400 });
    }

    if (isLikelyPromptInjection(message)) {
      return NextResponse.json({ reply: REFUSAL_MESSAGE, citations: [] });
    }

    const embedModel = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const embedResult = await embedModel.embedContent(message);
    const queryEmbedding = embedResult.embedding.values;

    const { data: retrievedDocs } = await supabase.rpc("match_legal_articles", {
      query_embedding: queryEmbedding,
      match_threshold: 0.55,
      match_count: 4,
    });

    const contextBlock = (retrievedDocs ?? [])
      .map(
        (d: any, i: number) =>
          `[Source ${i + 1}] ${d.act_name} ${d.section_number ?? ""} - ${d.title}:\n${d.content}\nURL: ${d.source_url ?? "N/A"}`
      )
      .join("\n\n");

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: LAWLENS_SYSTEM_PROMPT,
    });

    const prompt = contextBlock
      ? `Verified Indian Legal Context:\n${contextBlock}\n\nUser Question:\n${message}`
      : `No direct RAG source matched. Answer only if you are certain about Indian law, otherwise state you cannot verify.\n\nUser Question:\n${message}`;

    const result = await model.generateContent(prompt);
    const reply = result.response.text();

    return NextResponse.json({
      reply,
      citations: (retrievedDocs ?? []).map((d: any) => ({
        act: d.act_name,
        section: d.section_number,
        title: d.title,
        url: d.source_url,
      })),
    });
  } catch (err: any) {
    if (err?.status === 429 || err?.message?.includes("quota")) {
      return NextResponse.json(
        {
          error:
            "LawLens is currently experiencing high demand on our free-tier AI quota. Please wait a minute and try again.",
        },
        { status: 429 }
      );
    }
    console.error("LawLens API Error:", err);
    return NextResponse.json(
      { error: "Unable to process request right now." },
      { status: 500 }
    );
  }
}
