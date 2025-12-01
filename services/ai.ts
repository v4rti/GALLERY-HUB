
import { GoogleGenAI } from "@google/genai";

// We create instances on demand to ensure latest API keys are used, especially for Veo/Pro Vision models
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Edits an image using Gemini 2.5 Flash Image based on a text prompt.
 */
export async function editImage(imageFile: File, prompt: string): Promise<string> {
  const base64Data = await fileToBase64(imageFile);
  const mimeType = imageFile.type;

  try {
    const ai = getAI();
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    return extractImageFromResponse(response);
  } catch (error) {
    console.error("Gemini Edit Error:", error);
    throw error;
  }
}

/**
 * Generates an image using Gemini 3 Pro Image Preview.
 * Supports Image Size configuration and Character References.
 */
export async function generateImageWithConfig(
  prompt: string, 
  size: '1K' | '2K' | '4K',
  referenceImages?: File[],
  maintainFace?: boolean
): Promise<string> {
  try {
    const ai = getAI();
    
    const parts: any[] = [];

    // Add reference images if provided
    if (referenceImages && referenceImages.length > 0) {
      const imageParts = await Promise.all(referenceImages.map(async (file) => ({
        inlineData: {
          data: await fileToBase64(file),
          mimeType: file.type
        }
      })));
      parts.push(...imageParts);
    }

    // Construct the text prompt
    let finalPrompt = prompt;
    if (referenceImages && referenceImages.length > 0) {
      finalPrompt += "\n\nUse the provided images as visual references for the character/subject.";
      if (maintainFace) {
        finalPrompt += " CRITICAL: Maintain the exact facial features, structure, and likeness of the character in the reference images. The face must look identical.";
      }
    }

    parts.push({ text: finalPrompt });

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: parts,
      },
      config: {
        imageConfig: {
          imageSize: size
        }
      }
    });

    return extractImageFromResponse(response);
  } catch (error) {
    console.error("Gemini Generate Error:", error);
    throw error;
  }
}

/**
 * Chat with Gemini using character reference images as context.
 */
export async function chatWithCharacter(
    message: string, 
    referenceImages: File[],
    history: {role: 'user' | 'model', text: string}[],
    modelId: string = 'gemini-2.5-flash'
): Promise<string> {
    const ai = getAI();
    
    // Convert reference files to inlineData parts
    const imageParts = await Promise.all(referenceImages.map(async (file) => ({
        inlineData: {
            data: await fileToBase64(file),
            mimeType: file.type
        }
    })));

    // Filter history to ensure valid sequence.
    // Gemini API requires the first turn to be 'user'. 
    // If our local history starts with a synthetic model greeting, we must skip it.
    const validHistory = history.filter((h, i) => {
        if (i === 0 && h.role === 'model') return false;
        return true;
    });

    const contents = [
        ...validHistory.map(h => ({
            role: h.role,
            parts: [{ text: h.text }]
        })),
        {
            role: 'user',
            parts: [...imageParts, { text: message }]
        }
    ];

    const response = await ai.models.generateContent({
        model: modelId,
        contents: contents,
        config: {
            systemInstruction: "You are Nano Banana, an expert character design assistant. You have access to the user's character reference images. Use them to provide consistent, creative, and detailed answers about the character. Analyze their visual features carefully."
        }
    });

    return response.text || "No response generated.";
}


// --- Helpers ---

function extractImageFromResponse(response: any): string {
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData) {
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("The model did not return an image.");
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
