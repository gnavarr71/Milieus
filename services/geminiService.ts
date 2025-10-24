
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
    const furnitureImagePart = {
      inlineData: {
        data: base64ImageData,
        mimeType: mimeType,
      },
    };

    const parts: ({ inlineData: { data: string; mimeType: string } } | { text: string })[] = [];
    let instruction = '';

    if (referenceImage) {
      const referenceImagePart = {
        inlineData: {
          data: referenceImage.base64,
          mimeType: referenceImage.type,
        },
      };

      if (isVariantGeneration) {
        // For variant generation, the scene is the primary input and the furniture is the object to place.
        // It's more of an "edit" operation. So, scene first, then new furniture.
        parts.push(referenceImagePart);
        parts.push(furnitureImagePart);

        instruction = `Task: Replace furniture in a scene.
Inputs: First image (existing scene with old furniture), Second image (new furniture).
Instruction:
1.  Identify the main furniture in the first image (the scene).
2.  Replace it with the new furniture from the second image.
3.  The scene's background, lighting, camera angle, and all other objects must remain unchanged.
4.  Place the new furniture in the exact same position, scale, and perspective as the old furniture.
5.  The new furniture's appearance from the second image must be perfectly preserved.
6.  Adjust lighting and shadows on the new furniture to seamlessly match the scene.
7.  For context, the original scene was described as: "${textPrompt}".`;
      } else {
        // For initial generation, the furniture is the primary object.
        // So, furniture first, then reference scene.
        parts.push(furnitureImagePart);
        parts.push(referenceImagePart);
        
        const textPromptLine = textPrompt ? `4. Consider the user's text prompt for additional details: "${textPrompt}".\n` : '';
        const finalRuleNumber = textPrompt ? 5 : 4;

        instruction = `Task: Place furniture from the first image into a new scene inspired by the second image.
Inputs: First image (furniture), Second image (reference scene).
Instruction:
1.  Preserve the furniture's exact appearance, angle, and perspective from the first image.
2.  Create a new scene inspired by the style, lighting, and environment of the second (reference) image.
3.  Integrate the furniture into the new scene, adjusting only its lighting and shadows to match the environment for a photorealistic result.
${textPromptLine}${finalRuleNumber}. The final output image must be a square (1:1 aspect ratio). Use generative fill to create the scene around the furniture if needed, without distorting the furniture itself.`;
      }
    } else {
      parts.push(furnitureImagePart);
      instruction = `Task: Place furniture from an image into a new scene.
Input: An image of a piece of furniture.
Instruction:
1.  Preserve the furniture's exact appearance, angle, and perspective from the input image.
2.  Create a new background scene based on the user's description: "${textPrompt}".
3.  Integrate the furniture into the new scene, adjusting only its lighting and shadows to match the environment for a photorealistic result.
4.  The final output image must be a square (1:1 aspect ratio). Use generative fill to create the scene around the furniture if needed, without distorting the furniture itself.`;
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
    const instruction = `Upscale the provided image to a high resolution of 2048x2048 pixels.
Critical instructions:
1.  The output must be exactly 2048x2048 pixels.
2.  Do not add, remove, or change any content or objects in the image. The composition must be identical.
3.  Enhance existing details, sharpen edges, and refine textures. Preserve the original color palette and lighting.
4.  Output only the final, upscaled image.`;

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
    const instruction = `Task: Modify the provided image based on the user's request: "${modificationPrompt}".
Critical instructions:
1.  The main piece of furniture in the scene is a product. Its appearance, shape, angle, and details must NOT be changed.
2.  Apply the requested changes ONLY to the surrounding scene or by adding/removing other objects.
3.  The final output must be photorealistic and maintain the original 1:1 aspect ratio.`;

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
    
    const instruction = `Task: Adjust the lighting of the provided image.
Instruction: ${adjustmentDescription}.
Do not alter the content, composition, colors, or style in any other way. Only modify shadows and highlights as requested. The result must look natural and maintain the original 1:1 aspect ratio.`;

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
