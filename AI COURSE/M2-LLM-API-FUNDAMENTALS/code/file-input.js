
import { configDotenv } from "dotenv";
import { GoogleGenAI } from "@google/genai";
import fs from "node:fs/promises";
import path from "node:path";
import mime from "mime-types";

configDotenv();

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

if (!API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from .env");
}

const ai = new GoogleGenAI({
  apiKey: API_KEY,
});

// Application-level validation limits
const MAX_FILES = 10;
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB
const MAX_TEXT_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

// Files that we will upload through Gemini Files API
const UPLOADABLE_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

// Source files that we will read and send as text
const TEXT_EXTENSIONS = new Set([
  ".js", ".mjs", ".cjs",
  ".ts", ".tsx", ".jsx",
  ".py", ".json", ".txt",
  ".md", ".html", ".css",
  ".csv", ".xml", ".yaml", ".yml",
]);

async function validateFile(filePath) {
  if (typeof filePath !== "string" || !filePath.trim()) {
    throw new Error("Invalid file path.");
  }

  const absolutePath = path.resolve(filePath);

  let stats;

  try {
    stats = await fs.stat(absolutePath);
  } catch {
    throw new Error(`File does not exist: ${filePath}`);
  }

  if (!stats.isFile()) {
    throw new Error(`Not a regular file: ${filePath}`);
  }

  if (stats.size === 0) {
    throw new Error(`File is empty: ${filePath}`);
  }

  if (stats.size > MAX_FILE_SIZE) {
    throw new Error(`File exceeds 20 MB limit: ${filePath}`);
  }

  const extension = path.extname(absolutePath).toLowerCase();
  const mimeType = mime.lookup(absolutePath);

  return {
    absolutePath,
    extension,
    mimeType: mimeType || "application/octet-stream",
    size: stats.size,
  };
}

async function uploadFile(filePath, mimeType) {
  console.log(`Uploading: ${filePath}`);

  try {
    const uploadedFile = await ai.files.upload({
      file: filePath,
      config: {
        mimeType,
      },
    });

    if (!uploadedFile.uri) {
      throw new Error("Upload completed without a file URI.");
    }

    console.log(`Successfully uploaded: ${filePath}`);

    return {
      fileUri: uploadedFile.uri,
      mimeType: uploadedFile.mimeType || mimeType,
    };
  } catch (error) {
    throw new Error(
      `Failed to upload ${filePath}: ${error.message}`,
      { cause: error }
    );
  }
}

async function generateResponse({
  text = "",
  files = [],
} = {}) {
  try {
    // 1. Validate user input

    if (typeof text !== "string") {
      throw new Error("Text input must be a string.");
    }

    if (!Array.isArray(files)) {
      throw new Error("Files must be an array of file paths.");
    }

    if (files.length > MAX_FILES) {
      throw new Error(`Maximum ${MAX_FILES} files are allowed.`);
    }

    const cleanText = text.trim();

    if (!cleanText && files.length === 0) {
      throw new Error(
        "Please provide some text or at least one file."
      );
    }

    // 2. Start building Gemini content parts

    const parts = [];

    if (cleanText) {
      parts.push({
        text: cleanText,
      });
    }

    // 3. Process files

    for (const filePath of files) {
      const fileInfo = await validateFile(filePath);

      console.log(`Processing: ${filePath}`);

      // Handle source code and text documents directly
      if (TEXT_EXTENSIONS.has(fileInfo.extension)) {

        if (fileInfo.size > MAX_TEXT_FILE_SIZE) {
          throw new Error(
            `Text file exceeds 2 MB limit: ${filePath}`
          );
        }

        const content = await fs.readFile(
          fileInfo.absolutePath,
          "utf8"
        );

        parts.push({
          text: `
File name: ${path.basename(filePath)}

File content:
\`\`\`${fileInfo.extension.slice(1)}
${content}
\`\`\`
`,
        });

        continue;
      }

      // Reject unsupported file types
      if (!UPLOADABLE_TYPES.has(fileInfo.mimeType)) {
        throw new Error(
          `Unsupported file type: ${fileInfo.mimeType} (${filePath})`
        );
      }

      // Upload PDF and image files
      const uploadedFile = await uploadFile(
        fileInfo.absolutePath,
        fileInfo.mimeType
      );

      parts.push({
        fileData: {
          fileUri: uploadedFile.fileUri,
          mimeType: uploadedFile.mimeType,
        },
      });
    }

    // 4. Send request to Gemini

    console.log("Sending request to Gemini...");

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        {
          role: "user",
          parts,
        },
      ],
    });

    // 5. Validate Gemini response

    const responseText = response.text;

    if (!responseText) {
      throw new Error(
        "Gemini returned an empty response."
      );
    }

    return {
      success: true,
      data: responseText,
      error: null,
    };

  } catch (error) {
    console.error("Gemini Error:", error);

    return {
      success: false,
      data: null,
      error: error.message || "Something went wrong.",
    };
  }
}

// =================================
// TEST CASES
// =================================

async function main() {

  // CASE 1: Text only
  const result1 = await generateResponse({
    text: "Explain JavaScript promises.",
  });

  console.log("Text only:", result1.data);


  // CASE 2: PDF only
  // const result2 = await generateResponse({
  //   files: ["uploads/document.pdf"],
  // });

  // console.log("PDF only:", result2);


  // CASE 3: Multiple images
  // const result3 = await generateResponse({
  //   text: "Describe these images.",
  //   files: [
  //     "uploads/image.png",
  //     "uploads/image1.png",
  //   ],
  // });

  // console.log("Images:", result3);


  // CASE 4: JavaScript file
  // const result4 = await generateResponse({
  //   text: "Review this JavaScript code and find bugs.",
  //   files: ["uploads/script.js"],
  // });

  // console.log("JavaScript:", result4);


  // CASE 5: No input (validation error)
  // const result5 = await generateResponse({});

  // console.log("Empty input:", result5);
}

main().catch(console.error);
