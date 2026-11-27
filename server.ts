import express, { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "50mb" }));

const getGeminiClient = (apiVersion: string = "v1alpha") => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

function parseApiError(err: any): { isRateLimit: boolean; retryDelaySeconds: number; cleanMessage: string } {
  const errStr = typeof err?.message === "string" ? err.message : JSON.stringify(err || {});
  const isRateLimit =
    err?.status === 429 ||
    err?.code === 429 ||
    /RESOURCE_EXHAUSTED|quota|rate-limits|429/i.test(errStr);

  let retryDelaySeconds = 10;
  const retryMatch =
    errStr.match(/retry in\s+([\d.]+)\s*s/i) ||
    errStr.match(/"retryDelay":\s*"(\d+)s"/i);
  if (retryMatch && retryMatch[1]) {
    retryDelaySeconds = Math.max(3, Math.ceil(parseFloat(retryMatch[1])));
  }

  let cleanMessage = "An error occurred while generating speech.";
  if (isRateLimit) {
    cleanMessage = `Gemini Free Tier rate limit reached. Please wait ${retryDelaySeconds}s or switch to the Local Browser engine.`;
  } else if (err?.message) {
    cleanMessage = err.message;
  }

  return { isRateLimit, retryDelaySeconds, cleanMessage };
}

// Single-speaker TTS generation
app.post("/api/tts/generate", async (req: Request, res: Response) => {
  try {
    const { text, voiceName = "Kore", style, model } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Text is required to generate speech." });
    }

    const ai = getGeminiClient();

    // Default to gemini-3.8-flash-lite-tts for high efficiency and higher free-tier quota limits.
    // gemini-3.8-flash-lite-tts supports single-speaker speechMetadata and voiceConfig.
    const targetModel = model || "gemini-3.8-flash-lite-tts";

    const parts: any[] = [
      {
        text: text.trim(),
        ...(style ? { speechMetadata: { style: style.trim() } } : {}),
      },
    ];

    const generateCall = async (modelToUse: string) => {
      return await ai.models.generateContent({
        model: modelToUse,
        contents: [
          {
            role: "user",
            parts,
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName || "Kore" },
            },
          },
        },
      });
    };

    let response: any;
    try {
      response = await generateCall(targetModel);
    } catch (firstErr: any) {
      const errInfo = parseApiError(firstErr);
      // If flagship model failed with rate limit or quota, fallback to high-efficiency lite TTS
      if (errInfo.isRateLimit && targetModel !== "gemini-3.8-flash-lite-tts") {
        console.warn(`Model ${targetModel} hit rate limit, falling back to gemini-3.8-flash-lite-tts`);
        response = await generateCall("gemini-3.8-flash-lite-tts");
      } else {
        throw firstErr;
      }
    }

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(502).json({
        error: "No audio data received from Gemini Text-to-Speech engine.",
      });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
      voiceName,
      model: targetModel,
      durationEstimated: Math.max(1, Math.round(text.trim().split(/\s+/).length / 2.5)),
    });
  } catch (err: any) {
    console.error("TTS generation error:", err);
    const { isRateLimit, retryDelaySeconds, cleanMessage } = parseApiError(err);
    res.status(isRateLimit ? 429 : 500).json({
      error: cleanMessage,
      isRateLimit,
      retryDelaySeconds,
    });
  }
});

// Multi-speaker dialogue TTS generation
app.post("/api/tts/dialogue", async (req: Request, res: Response) => {
  try {
    const { turns, speaker1, speaker2 } = req.body;

    if (!Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: "Dialogue turns array is required." });
    }

    const spk1 = {
      name: speaker1?.name || "Alex",
      voiceName: speaker1?.voiceName || "Puck",
    };
    const spk2 = {
      name: speaker2?.name || "Sam",
      voiceName: speaker2?.voiceName || "Kore",
    };

    const ai = getGeminiClient();

    const parts = turns.map((turn: { speaker: string; text: string; style?: string }) => {
      const assignedSpeaker =
        turn.speaker.toLowerCase() === spk1.name.toLowerCase()
          ? spk1.name
          : spk2.name;

      return {
        text: `${assignedSpeaker}: ${turn.text.trim()}`,
        speechMetadata: {
          speaker: assignedSpeaker,
          ...(turn.style ? { style: turn.style.trim() } : {}),
        },
      };
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash-tts",
      contents: [
        {
          role: "user",
          parts,
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: spk1.name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: spk1.voiceName },
                },
              },
              {
                speaker: spk2.name,
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: spk2.voiceName },
                },
              },
            ],
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(502).json({
        error: "No audio data received from Gemini Dialogue engine.",
      });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: "audio/wav",
      speaker1: spk1,
      speaker2: spk2,
    });
  } catch (err: any) {
    console.error("Dialogue TTS error:", err);
    const { isRateLimit, retryDelaySeconds, cleanMessage } = parseApiError(err);
    res.status(isRateLimit ? 429 : 500).json({
      error: cleanMessage,
      isRateLimit,
      retryDelaySeconds,
    });
  }
});

// AI Script Enhancer
app.post("/api/tts/enhance-script", async (req: Request, res: Response) => {
  try {
    const { text, mode, language, customPrompt } = req.body;

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Text is required to enhance." });
    }

    let prompt = "";

    if (mode === "natural_speech") {
      prompt = `Enhance the following text for natural spoken delivery.
Add appropriate spoken vocal cues where fitting (like <breath>, <laugh>, <gasp>, or backchannels like |yeah|, |mhm|), use natural contractions, and format punctuation to create realistic cadence.
Text:
${text}

Return ONLY the enhanced text, with no extra conversational preamble or markdown code fences.`;
    } else if (mode === "podcast_dialogue") {
      prompt = `Transform this topic/text into a natural 2-person podcast conversation between "Alex" and "Sam".
Alex is an enthusiastic, engaging host. Sam is an articulate, curious co-host.
Format each line strictly as:
Speaker: Dialogue
Example:
Alex: Welcome back everyone! Today we're exploring something wild.
Sam: That's right, |yeah| this caught everyone by surprise.

Topic/Text:
${text}

Return ONLY the formatted lines (one per line, starting with "Alex: " or "Sam: "). No code blocks or preamble.`;
    } else if (mode === "clarity_cleanup") {
      prompt = `Rewrite and clean up the following text specifically for Text-to-Speech reading:
1. Expand abbreviations and acronyms where helpful for speech (e.g. "approx." -> "approximately", "$50" -> "fifty dollars", "AI" -> "A.I.").
2. Strip markdown headers, asterisks, bullet dots, and raw URLs.
3. Keep sentences concise, rhythmic, and easy to pronounce clearly.
Text:
${text}

Return ONLY the cleaned spoken script.`;
    } else if (mode === "translate") {
      prompt = `Translate this text into ${language || "Spanish"} while optimizing the phrasing for natural conversational spoken audio.
Text:
${text}

Return ONLY the translated spoken text.`;
    } else {
      prompt = customPrompt
        ? `${customPrompt}\n\nText:\n${text}`
        : `Refine this text for professional voiceover:\n${text}`;
    }

    try {
      const ai = getGeminiClient("v1beta");
      const geminiCall = ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });

      // 6 second timeout
      const timeoutPromise = new Promise<null>((_, reject) =>
        setTimeout(() => reject(new Error("Timeout")), 6000)
      );

      const response: any = await Promise.race([geminiCall, timeoutPromise]);
      const result = response?.text || text;
      return res.json({ result: result.trim() });
    } catch {
      // Local heuristic fallback if network is slow
      let fallback = text;
      if (mode === "natural_speech") {
        fallback = `<breath> ${text.replace(/([.!?])\s+/g, "$1 <breath> ")}`;
      } else if (mode === "clarity_cleanup") {
        fallback = text
          .replace(/#+\s*/g, "")
          .replace(/\*{1,2}/g, "")
          .replace(/https?:\/\/\S+/g, "link")
          .replace(/\bAI\b/g, "A.I.")
          .replace(/\bapprox\./g, "approximately");
      } else if (mode === "podcast_dialogue") {
        const sentences = text.split(/(?<=[.?!])\s+/);
        fallback = sentences
          .map((s, i) => `${i % 2 === 0 ? "Alex" : "Sam"}: ${s}`)
          .join("\n");
      }
      return res.json({ result: fallback.trim() });
    }
  } catch (err: any) {
    console.error("Script enhancement error:", err);
    res.status(500).json({
      error: err?.message || "Failed to enhance script.",
    });
  }
});

// Setup Vite middleware in dev or static serving in production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, () => {
    console.log(`VoxStudio server listening on http://localhost:${PORT}`);
  });
}

startServer();
