// DeepAI Service для генерации изображений
const DEEPAI_API_KEY: string = 'ac6e4900-f2cc-45fc-ab1d-f567e145748d';
const DEEPAI_API_URL: string = 'https://api.deepai.org/api/text2img';

export const generateImageWithDeepAI = async (prompt: string, style: string): Promise<string> => {
  try {
    console.log('Starting DeepAI generation with prompt:', prompt);

    const enhancedPrompt = enhancePrompt(prompt, style);

    const formData = new FormData();
    formData.append('text', enhancedPrompt);
    formData.append('image_size', '512');

    console.log('Sending request to DeepAI...');

    const response = await fetch(DEEPAI_API_URL, {
      method: 'POST',
      headers: {
        'Api-Key': DEEPAI_API_KEY,
      },
      body: formData
    });

    console.log('DeepAI response status:', response.status);

    if (response.status === 402) {
      throw new Error('Требуется оплата API. Пожалуйста, проверьте ваш баланс на DeepAI.');
    }

    if (response.status === 403) {
      throw new Error('Неверный API ключ или доступ запрещен.');
    }

    if (response.status === 429) {
      throw new Error('Превышен лимит запросов. Попробуйте позже.');
    }

    if (!response.ok) {
      throw new Error(`Ошибка API: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('DeepAI response data:', data);

    if (data.output_url) {
      return data.output_url;
    } else if (data.err) {
      throw new Error(data.err);
    } else {
      throw new Error('Неизвестная ошибка от DeepAI API');
    }
  } catch (error) {
    console.error('DeepAI API Error:', error);
    throw new Error((error as Error).message || 'Ошибка при генерации изображения');
  }
};

const enhancePrompt = (prompt: string, style: string): string => {
  const styleEnhancements: { [key: string]: string } = {
    realistic: 'high quality, photorealistic, detailed, professional photography, sharp focus',
    anime: 'anime style, Japanese animation, vibrant colors, detailed eyes, manga style',
    cartoon: 'cartoon style, colorful, stylized, fun, animated series style',
    fantasy: 'fantasy art, magical, epic, dramatic lighting, mystical, RPG style',
    cyberpunk: 'cyberpunk, futuristic, neon lights, sci-fi, Blade Runner style, technological',
    minimalistic: 'minimalistic, simple, clean lines, modern, abstract, elegant'
  };

  const enhancement = styleEnhancements[style] || styleEnhancements.realistic;
  return `${prompt}, ${enhancement}, avatar portrait, high resolution`;
};

export const urlToFile = async (imageUrl: string, fileName: string = 'deepai-generated.png'): Promise<File> => {
  try {
    console.log('Converting URL to file:', imageUrl);

    const response = await fetch(imageUrl);

    if (!response.ok) {
      throw new Error(`Failed to fetch image: ${response.status}`);
    }

    const blob = await response.blob();

    if (blob.size === 0) {
      throw new Error('Downloaded image is empty');
    }

    console.log('Successfully converted URL to file');
    return new File([blob], fileName, {
      type: blob.type || 'image/png',
      lastModified: Date.now()
    });
  } catch (error) {
    console.error('Error converting URL to file:', error);
    throw new Error('Не удалось обработать сгенерированное изображение');
  }
};
