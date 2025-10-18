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

    let instruction = 'The user prompt may be in English, German, or Spanish. Interpret it accurately to generate the scene. ';

    if (referenceImage) {
      parts.push({
        inlineData: {
          data: referenceImage.base64,
          mimeType: referenceImage.type,
        },
      });
      
      if (isVariantGeneration) {
        // Specific instruction for replacing furniture in an existing scene.
        instruction += `The user wants to replace the furniture in a scene. The first image provided is the NEW piece of furniture. The second image is the existing scene which CONTAINS the OLD furniture. Your task is to replace the old furniture in the second image with the new furniture from the first image, ensuring the new furniture's structure, materials, and appearance are perfectly preserved. The new furniture should be placed in the exact same position, with the same perspective and lighting as the old furniture. The rest of the scene from the second image must remain completely unchanged. The final image should be photorealistic.`;
      } else {
        // General instruction for using a reference image for style.
        instruction += `Using the second image as a reference for the environment, style, and lighting, place the furniture from the first image into that scene. It is critical to maintain the furniture's original structure, construction details, materials, and perspective as accurately as possible. Do not alter the furniture itself. The final image should be photorealistic.`;
      }
    } else {
      // Instruction for when there is only a text prompt
      instruction += `Place the furniture from the provided image into a new scene described as follows: "${textPrompt}". It is critical to maintain the original furniture's structure, construction details, materials, lighting, and perspective as accurately as possible. Do not alter the furniture itself. The final image should be photorealistic.`;
    }
    
    // Add user's text prompt if it exists and there's a reference image, to refine the result.
    if (textPrompt && referenceImage) {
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

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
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
    // A more forceful and direct prompt for the 2x upscaling task.
    const instruction = `Your task is to upscale the provided image by a factor of 2 (2x). The output resolution must be exactly double the original. For example, a 1024x1024 image must be upscaled to 2048x2048. It is critical that you do not change the content, composition, colors, or style of the original image. Your sole function is to increase the resolution while enhancing the existing details to be sharp and clear at the new, higher resolution. Do not add, remove, or alter any elements.`;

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

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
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
    const instruction = `The user's request for changes may be in English, German, or Spanish. Please interpret it accurately. Given the provided image, apply the following changes as described: "${modificationPrompt}". It is critical to preserve the overall composition, style, and original furniture of the image. When making modifications, ensure the furniture's core structure, construction, and materials remain completely unchanged, even when adding decorative elements. Implement the requested modifications accurately. For example, if asked to "add a vase on the table", add the vase without altering the table itself.`;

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

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    throw new Error("No modified image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API for image modification:", error);
    throw error;
  }
}


export async function adjustImageLighting(
  base64ImageData: string,
  mimeType: string,
  lightingLevel: number,
): Promise<string> {
  try {
    let description = "as is";
    if (lightingLevel > 35) {
      description = "significantly brighter";
    } else if (lightingLevel > 10) {
      description = "brighter";
    } else if (lightingLevel < -35) {
      description = "significantly darker";
    } else if (lightingLevel < -10) {
      description = "darker";
    }
    
    const instruction = `Your task is to adjust the lighting of the provided image to be ${description}. Do not alter the content, composition, colors, or style in any other way. Only modify the overall brightness, shadows, and highlights to match the request, ensuring the result looks natural and photorealistic.`;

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

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        const base64ImageBytes: string = part.inlineData.data;
        return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
      }
    }
    
    throw new Error("No lighting-adjusted image data found in the API response.");

  } catch (error) {
    console.error("Error calling Gemini API for lighting adjustment:", error);
    throw error;
  }
}