import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function generateImageFromPrompt(
  base64ImageData: string,
  mimeType: string,
  textPrompt: string,
  referenceImage?: { base64: string; type: string },
  isVariantGeneration?: boolean
): Promise<string> {
  try {
    const parts: ({ inlineData: { data: string, mimeType: string } } | { text: string })[] = [
      { // Furniture image is always first
        inlineData: {
          data: base64ImageData,
          mimeType: mimeType,
        },
      },
    ];

    let instruction = 'The user prompt may be in English, German, or Spanish. Interpret it accurately to generate the scene. The final output image must have a 1:1 aspect ratio. ';

    if (referenceImage) {
      parts.push({
        inlineData: {
          data: referenceImage.base64,
          mimeType: referenceImage.type,
        },
      });
      
      if (isVariantGeneration) {
        instruction += `TASK: Replace furniture in a scene.
You are given two images and an optional text description.
- The FIRST image contains the NEW furniture to be placed.
- The SECOND image is the existing scene which contains the OLD furniture.
- The text prompt, if provided, describes the original scene.

Your goal is to replace the OLD furniture in the SECOND image with the NEW furniture from the FIRST image, while keeping the rest of the scene IDENTICAL.

Follow these instructions with extreme precision:
1.  **Preserve the Scene:** The background, lighting, camera angle, and all other objects in the SECOND image must remain COMPLETELY UNCHANGED in the final output. This is the most important rule.
2.  **Identify and Replace:** Identify the main piece of furniture in the SECOND image (the OLD furniture). Remove it, and place the NEW furniture from the FIRST image in the exact same position, scale, and perspective.
3.  **Integrate Seamlessly:** The lighting and shadows on the NEW furniture must be adjusted to perfectly match the lighting of the scene in the SECOND image, making it look photorealistic.
4.  **Maintain Furniture Integrity:** The NEW furniture's appearance, color, texture, proportions, and construction details from the FIRST image must be preserved perfectly. DO NOT distort, stretch, or alter its measurements.`;

        if (textPrompt) {
          instruction += `\nFor context, the original scene was described as: "${textPrompt}". Use this description to help you understand the scene you must preserve from the SECOND image.`;
        }
      } else {
        // General instruction for using a reference image for style.
        instruction += `Using the second image as a reference for the environment, style, and lighting, place the furniture from the first image into that scene. **CRITICAL:** It is imperative to maintain the furniture's original structure, construction details, materials, proportions, measurements, and perspective with absolute accuracy. DO NOT alter, distort, or stretch the furniture itself. The final image must be a photorealistic and precise representation of the product in the new setting.`;
      }
    } else {
      // Instruction for when there is only a text prompt
      instruction += `Place the furniture from the provided image into a new scene described as follows: "${textPrompt}". **CRITICAL:** It is imperative to maintain the original furniture's structure, construction details, materials, proportions, measurements, and perspective with absolute accuracy. DO NOT alter, distort, or stretch the furniture itself. The lighting on the furniture should match the new scene. The final image must be a photorealistic and precise representation of the product in the new setting.`;
    }
    
    // Add user's text prompt if it exists and there's a reference image, to refine the result.
    if (textPrompt && referenceImage && !isVariantGeneration) {
        instruction += ` Pay attention to the following user instructions for modifications or additions: "${textPrompt}".`;
    }

    // Add the instruction text part
    parts.push({ text: instruction });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        throw new Error(`Request was blocked: ${blockReason}. Please adjust your prompt or image.`);
      }
      throw new Error("API returned an empty response. This might be due to a safety block or an internal error.");
    }
    
    const candidate = response.candidates[0];

    for (const part of candidate.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    const textResponse = response.text?.trim();
    if (textResponse) {
      throw new Error(`API returned text instead of an image: "${textResponse}"`);
    }

    throw new Error("No image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    // Re-throw the original error to be handled by the UI component.
    // This allows for more specific error handling based on the error type/message.
    throw error;
  }
}

export async function upscaleImage(
  base64ImageData: string,
  mimeType: string
): Promise<string> {
  try {
    const instruction = `**CRITICAL TASK:** UPSCALE IMAGE 2X.
**INPUT:** Provided image (assume 1024x1024).
**OUTPUT REQUIREMENTS:**
1. **RESOLUTION:** 2048x2048 pixels. This is a strict requirement.
2. **CONTENT:** Identical to the input image. DO NOT add, remove, or modify any objects, characters, or scenery.
3. **STYLE & COLOR:** Identical to the input image. Preserve all colors, lighting, shadows, and overall aesthetic.
4. **DETAIL ENHANCEMENT:** Increase detail and sharpness so the image is crisp at 2048x2048. Do not introduce new textures; enhance existing ones.
**ACTION:** Generate the upscaled image.`;

    const parts = [
      {
        inlineData: {
          data: base64ImageData,
          mimeType: mimeType,
        },
      },
      { text: instruction },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        throw new Error(`Upscaling was blocked: ${blockReason}. Please try a different image.`);
      }
      throw new Error("API returned an empty response during upscaling.");
    }

    const candidate = response.candidates[0];
    for (const part of candidate.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    const textResponse = response.text?.trim();
    if (textResponse) {
      throw new Error(`API returned text instead of an upscaled image: "${textResponse}"`);
    }
    
    throw new Error("No upscaled image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API for upscaling:", error);
    throw error;
  }
}

export async function modifyImage(
  base64ImageData: string,
  mimeType: string,
  modificationPrompt: string,
): Promise<string> {
  try {
    const instruction = `The user's request for changes may be in English, German, or Spanish. Please interpret it accurately. Given the provided image, apply the following changes as described: "${modificationPrompt}". **CRITICAL:** Preserve the overall composition, style, and original furniture of the image. When making modifications, ensure the furniture's core structure, construction details, materials, and measurements remain completely unchanged. DO NOT distort the furniture. For example, if asked to "add a vase on the table", add the vase without altering the table itself. Implement the requested modifications accurately. The final output image must maintain the original 1:1 aspect ratio.`;

    const parts = [
      {
        inlineData: {
          data: base64ImageData,
          mimeType: mimeType,
        },
      },
      { text: instruction },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        throw new Error(`Modification was blocked: ${blockReason}. Please adjust your prompt.`);
      }
      throw new Error("API returned an empty response during modification.");
    }
    
    const candidate = response.candidates[0];
    for (const part of candidate.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    const textResponse = response.text?.trim();
    if (textResponse) {
      throw new Error(`API returned text instead of a modified image: "${textResponse}"`);
    }

    throw new Error("No modified image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API for image modification:", error);
    throw error;
  }
}


export async function adjustImageLevels(
  base64ImageData: string,
  mimeType: string,
  shadowsLevel: number,
  highlightsLevel: number
): Promise<string> {
  try {
    const getLevelDescription = (level: number): string => {
      const absLevel = Math.abs(level);
      let intensity = "";
      if (absLevel > 35) {
        intensity = "significantly ";
      } else if (absLevel > 10) {
        intensity = "moderately ";
      }
      
      const direction = level > 0 ? 'brighter' : 'darker';
      return `${intensity}${direction}`;
    }

    const instructions: string[] = [];

    if (shadowsLevel !== 0) {
      instructions.push(`make the shadows ${getLevelDescription(shadowsLevel)}`);
    }

    if (highlightsLevel !== 0) {
      instructions.push(`make the highlights ${getLevelDescription(highlightsLevel)}`);
    }

    if (instructions.length === 0) {
        // This case should be prevented by a disabled button in the UI
        throw new Error("No lighting adjustments were requested.");
    }
    
    const adjustmentDescription = instructions.join(' and ');
    
    const instruction = `Your task is to adjust the lighting of the provided image to ${adjustmentDescription}. Do not alter the content, composition, colors, or style in any other way. Only modify the shadows and highlights to match the request, ensuring the result looks natural and photorealistic. The final output image must maintain the original 1:1 aspect ratio.`;

    const parts = [
      {
        inlineData: {
          data: base64ImageData,
          mimeType: mimeType,
        },
      },
      { text: instruction },
    ];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    if (!response.candidates || response.candidates.length === 0) {
      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        throw new Error(`Adjustment was blocked: ${blockReason}.`);
      }
      throw new Error("API returned an empty response during lighting adjustment.");
    }
    
    const candidate = response.candidates[0];
    for (const part of candidate.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    const textResponse = response.text?.trim();
    if (textResponse) {
      throw new Error(`API returned text instead of an adjusted image: "${textResponse}"`);
    }

    throw new Error("No lighting-adjusted image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API for lighting adjustment:", error);
    throw error;
  }
}