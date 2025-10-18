export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // result is "data:image/jpeg;base64,LzlqLzRBQ...""
        // we only want the part after the comma
        const base64String = reader.result.split(',')[1];
        resolve(base64String);
      } else {
        reject(new Error('Failed to read file as base64 string.'));
      }
    };
    reader.onerror = (error) => reject(error);
  });
}

// Helper to convert data URL to a different format. Not exported.
const convertImageFormat = (
  dataUrl: string,
  format: "image/jpeg" | "image/png"
): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return reject(new Error("Could not get canvas context"));
      }
      // If converting to JPG, fill the background with white as JPG doesn't support transparency.
      if (format === 'image/jpeg') {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      // Use 0.9 quality for JPG for a good balance of size and quality.
      const convertedDataUrl = canvas.toDataURL(format, 0.9);
      resolve(convertedDataUrl);
    };
    img.onerror = (err) => {
      console.error("Failed to load image for conversion", err);
      reject(new Error("Failed to load image for conversion."));
    };
    img.src = dataUrl;
  });
};

export const handleDownload = async (
  dataUrl: string,
  format: "png" | "jpeg"
) => {
  try {
    let urlToDownload = dataUrl;
    // Fix: Explicitly type `mimeType` to satisfy the `convertImageFormat` function's signature.
    const mimeType: "image/jpeg" | "image/png" = `image/${format}`;

    const sourceMimeType = dataUrl.substring(
      dataUrl.indexOf(":") + 1,
      dataUrl.indexOf(";")
    );

    if (sourceMimeType !== mimeType) {
      urlToDownload = await convertImageFormat(dataUrl, mimeType);
    }

    const link = document.createElement("a");
    link.href = urlToDownload;
    link.download = `generated-scene.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (error) {
    console.error("Error during image download:", error);
    alert("Could not download image. Please check the console for more details.");
  }
};