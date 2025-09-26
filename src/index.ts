import express, { Request, Response } from "express";
import fetch from "node-fetch";
import { randomUUID } from "crypto";

const app = express();
app.use(express.json());

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";

app.post("/api/chat", async (req: Request, res: Response) => {
  const start = Date.now();
  const { taskId, messages } = req.body as {
    taskId: string;
    messages: { role: string; content: string }[];
  };
  const conversationId = (req.query.conversationId as string) ?? randomUUID();

  if (!taskId || !messages) {
    return res.status(400).json({ error: "taskId and messages required" });
  }

  const userText = messages.map(m => `${m.role}: ${m.content}`).join("\n");
  const prompt = `Task: ${taskId}\n\n${userText}\n\nAssistant:`;

  try {
    const resp = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        model: "hf.co/bartowski/Llama-3.2-3B-Instruct-GGUF:Q4_K_M", 
        prompt,
        stream: false
      })
    });

    const data = (await resp.json()) as unknown;

    const total_duration = Date.now() - start;
    return res.json({
      conversationId,
      message: {
        content_type: "text",
        content: (data as any).response ?? (data as any).generated ?? ""
      },
      total_duration
    });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`listening on ${port}`));
