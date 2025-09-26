import express, { Request, Response } from "express";
import fetch from "node-fetch";
import { randomUUID } from "crypto";

const app = express();
app.use(express.json());

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";

app.post("/api/chat", async (req: Request, res: Response) => {
  const start = Date.now();
  const { task_id, item_indexes, messages } = req.body as {
    task_id: string;
    item_indexes?: number[];
    messages: { role: string; content: string }[];
  };
  const providedConversationId = req.query.conversationId as string;
  const conversation_id = providedConversationId ?? randomUUID();

  if (!task_id || !messages) {
    return res.status(400).json({ error: "task_id and messages required" });
  }

  const userText = messages.map(m => `${m.role}: ${m.content}`).join("\n");
  const prompt = `Task: ${task_id}\nItems: ${item_indexes?.join(", ") ?? "N/A"}\n\n${userText}\n\nAssistant:`;

  try {
    let conversation_label: string | undefined;

    if (!providedConversationId) {
      const firstQuestion = messages[0]?.content ?? "Conversation";
      const labelPrompt = `Generate a short label/title for this conversation based on: "${firstQuestion}". Use a maximum of 5 words. Respond with only the title, nothing else.`;


      const labelResp = await fetch(`${OLLAMA_URL}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          model: "hf.co/bartowski/Llama-3.2-3B-Instruct-GGUF:Q4_K_M", 
          prompt: labelPrompt,
          stream: false
        })
      });

      const labelData = (await labelResp.json()) as any;
      conversation_label = labelData.response ?? labelData.generated ?? "Conversation";
    }

    const resp = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        model: "hf.co/bartowski/Llama-3.2-3B-Instruct-GGUF:Q4_K_M", 
        prompt,
        stream: false
      })
    });

    const data = (await resp.json()) as any;
    const total_duration = Date.now() - start;

    const responsePayload: Record<string, unknown> = {
      message: {
        content_type: "text",
        content: data.response ?? data.generated ?? ""
      },
      total_duration
    };

    if (!providedConversationId) {
      responsePayload.conversation_id = conversation_id;
      responsePayload.conversation_label = conversation_label;
    }

    return res.json(responsePayload);
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`listening on ${port}`));
