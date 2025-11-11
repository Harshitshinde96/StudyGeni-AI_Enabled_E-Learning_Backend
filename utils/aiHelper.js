import { ai, GEMINI_MODEL } from "../config/ai.js";
import mammoth from "mammoth";
import pptx2json from "pptx2json";
import fetch from "node-fetch";
import fs from "fs";
import path from "path";

// Detect MIME type from file extension
const getMimeTypeFromExtension = (fileUrl) => {
  const ext = path.extname(fileUrl).toLowerCase();
  const map = {
    ".pdf": "application/pdf",
    ".doc": "application/msword",
    ".docx":
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".ppt": "application/vnd.ms-powerpoint",
    ".pptx":
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  };
  return map[ext] || "application/pdf";
};

// Safely extract text from Gemini responses
const safeGeminiText = (response) => {
  try {
    if (response?.response?.text) return response.response.text();
    if (response?.candidates?.length)
      return response.candidates
        .map((c) => c.content?.parts?.map((p) => p.text).join(" "))
        .join(" ");
    return "⚠️ No text returned from Gemini.";
  } catch {
    return "⚠️ Unexpected response format.";
  }
};

// Extract plain text from Word and PowerPoint files
const extractTextFromFile = async (fileUrl, mimeType) => {
  const res = await fetch(fileUrl);
  if (!res.ok) throw new Error(`Failed to fetch file: ${res.statusText}`);

  const buffer = Buffer.from(await res.arrayBuffer());
  const tempPath = path.join("temp", `temp_${Date.now()}`);
  fs.mkdirSync("temp", { recursive: true });
  fs.writeFileSync(tempPath, buffer);

  try {
    if (mimeType.includes("word")) {
      const { value } = await mammoth.extractRawText({ path: tempPath });
      return value.trim();
    }
    if (mimeType.includes("powerpoint")) {
      const slides = await pptx2json(tempPath);
      return slides
        .map((s) => (s.texts ? s.texts.map((t) => t.text).join(" ") : ""))
        .join("\n\n")
        .trim();
    }
    throw new Error("Unsupported file type for text extraction");
  } finally {
    fs.unlinkSync(tempPath);
  }
};

// Generate AI summary for PDFs, Word, and PowerPoint
export const generateAISummary = async (fileUrl, title) => {
  const mimeType = getMimeTypeFromExtension(fileUrl);

  try {
    if (mimeType === "application/pdf") {
      const res = await fetch(fileUrl);
      if (!res.ok) throw new Error(`Failed to fetch PDF: ${res.statusText}`);
      const pdfBuffer = await res.arrayBuffer();

      const contents = [
        {
          text: "Summarize this document in clear, concise bullet points for students.",
        },
        {
          inlineData: {
            mimeType: "application/pdf",
            data: Buffer.from(pdfBuffer).toString("base64"),
          },
        },
      ];

      const result = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
      });
      return safeGeminiText(result);
    }

    const text = await extractTextFromFile(fileUrl, mimeType);
    const result = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          parts: [
            {
              text: `Summarize this text in concise bullet points for students:\n\n${text}`,
            },
          ],
        },
      ],
    });

    return safeGeminiText(result);
  } catch (error) {
    console.error("AI Summary Error:", error);
    throw error;
  }
};

// Generate AI quiz from document content
export const generateAIQuiz = async (fileUrl, title) => {
  const mimeType = getMimeTypeFromExtension(fileUrl);

  try {
    if (mimeType === "application/pdf") {
      const res = await fetch(fileUrl);
      if (!res.ok) throw new Error(`Failed to fetch PDF: ${res.statusText}`);
      const pdfBuffer = await res.arrayBuffer();

      const contents = [
        {
          text: `Generate 5 multiple-choice questions from this document. 
                 Each question must have 4 options and specify the correct answer in JSON format.`,
        },
        {
          inlineData: {
            mimeType: "application/pdf",
            data: Buffer.from(pdfBuffer).toString("base64"),
          },
        },
      ];

      const result = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents,
      });
      return safeGeminiText(result);
    }

    const text = await extractTextFromFile(fileUrl, mimeType);
    const result = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [
        {
          parts: [
            {
              text: `Generate 5 multiple-choice questions from this text. Format as JSON:\n[\n  {"question":"...","options":["A","B","C","D"],"answer":"C"}\n]\n\n${text}`,
            },
          ],
        },
      ],
    });

    return safeGeminiText(result);
  } catch (error) {
    console.error("AI Quiz Error:", error);
    throw error;
  }
};
