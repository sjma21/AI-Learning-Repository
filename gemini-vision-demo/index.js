import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function main() {
  try {
    const imagePath = process.argv[2] ?? "image.png";
    const extension = path.extname(imagePath).toLowerCase();
    const mimeType = MIME_TYPES[extension];

    if (!process.env.GEMINI_API_KEY) {
      throw new Error("Missing GEMINI_API_KEY in .env");
    }

    if (!mimeType) {
      throw new Error(
        `Unsupported image type "${extension}". Use a PNG, JPG, JPEG, or WEBP file.`
      );
    }

    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    // Read image
    const imageBytes = fs.readFileSync(imagePath);

    // Convert image to base64
    const base64Image = imageBytes.toString("base64");

    // Send image + prompt
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `
      Extract the following fields from this receipt:
      
      - store_name
      - purchase_date
      - total_amount
      - purchased_items
      
      Return ONLY valid JSON.
      `,
            },
            {
              inlineData: {
                mimeType: "image/png",
                data: base64Image,
              },
            },
          ],
        },
      ],
    });

    console.log("\n=== MODEL RESPONSE ===\n");
    console.log(response.text);

  } catch (error) {
    console.error(error);
  }
}

main();
