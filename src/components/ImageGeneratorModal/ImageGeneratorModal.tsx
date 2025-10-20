import React, { useState } from 'react';
import './ImageGeneratorModal.css';
import { generateImageWithDeepAI, urlToFile } from '../../services/deepaiService';

interface ImageGeneratorModalProps {
  onGenerate: (image: File) => void;
  onClose: () => void;
}

interface StyleOption {
  id: string;
  name: string;
  description: string;
}

const ImageGeneratorModal: React.FC<ImageGeneratorModalProps> = ({ onGenerate, onClose }) => {
  const [prompt, setPrompt] = useState<string>('');
  const [style, setStyle] = useState<string>('realistic');
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedImage, setGeneratedImage] = useState<File | null>(null);
  const [error, setError] = useState<string>('');
  const [generationTime, setGenerationTime] = useState<number>(0);

  const styles: StyleOption[] = [
    { id: 'realistic', name: 'Реалистичный', description: 'Фотографическое качество' },
    { id: 'anime', name: 'Аниме', description: 'Стиль японской анимации' },
    { id: 'cartoon', name: 'Мультяшный', description: 'Яркий и стилизованный' },
    { id: 'fantasy', name: 'Фэнтези', description: 'Волшебство и магия' },
    { id: 'cyberpunk', name: 'Киберпанк', description: 'Футуристичный неоновый стиль' },
    { id: 'minimalistic', name: 'Минимализм', description: 'Простота и элегантность' }
  ];

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError('Пожалуйста, введите описание изображения');
      return;
    }

    if (prompt.length < 10) {
      setError('Описание должно содержать минимум 10 символов');
      return;
    }

    setIsGenerating(true);
    setError('');
    setGenerationTime(0);

    const startTime = Date.now();

    try {
      const imageUrl = await generateImageWithDeepAI(prompt, style);
      const imageFile = await urlToFile(imageUrl, `deepai-${style}-avatar.png`);
      setGeneratedImage(imageFile);

      const endTime = Date.now();
      setGenerationTime(Math.round((endTime - startTime) / 1000));

    } catch (err) {
      setError((err as Error).message || 'Произошла ошибка при генерации изображения');
      console.error('Generation error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUseImage = () => {
    if (generatedImage) {
      onGenerate(generatedImage);
    }
  };

  const handlePromptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setPrompt(e.target.value);
    if (error) setError('');
  };

  const handleRegenerate = () => {
    setGeneratedImage(null);
    handleGenerate();
  };

  return (
    <div className="image-generator-modal">
      <div className="modal-content">
        <div className="modal-header">
          <div className="header-text">
            <h2>Генерация изображения</h2>
            <p>Создайте уникальное изображение с помощью нейросети DeepAI</p>
          </div>
          <button className="close-button" onClick={onClose}>×</button>
        </div>

        <div className="generator-container">
          <div className="input-section">
            <div className="form-group">
              <label htmlFor="prompt">Опишите ваше изображение *</label>
              <textarea
                id="prompt"
                value={prompt}
                onChange={handlePromptChange}
                placeholder="Например: портрет молодого человека с голубыми глазами и улыбкой, фон природы, солнечный день..."
                rows={4}
                disabled={isGenerating}
              />
              <div className="char-count">
                {prompt.length}/1000 символов
              </div>
              {error && <div className="error-message">{error}</div>}
            </div>

            <div className="form-group">
              <label>Стиль изображения</label>
              <div className="style-grid">
                {styles.map((styleItem) => (
                  <div
                    key={styleItem.id}
                    className={`style-card ${style === styleItem.id ? 'selected' : ''} ${isGenerating ? 'disabled' : ''}`}
                    onClick={() => !isGenerating && setStyle(styleItem.id)}
                  >
                    <div className="style-icon">{getStyleIcon(styleItem.id)}</div>
                    <div className="style-info">
                      <h4>{styleItem.name}</h4>
                      <p>{styleItem.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="generation-info">
              <p>🚀 Используется нейросеть DeepAI для генерации изображений</p>
              <p>⏱️ Генерация занимает 15-45 секунд</p>
              <p>💡 Бесплатно до 100 изображений в месяц</p>
            </div>

            <button
              className="generate-button"
              onClick={handleGenerate}
              disabled={!prompt.trim() || prompt.length < 10 || isGenerating}
            >
              {isGenerating ? (
                <>
                  <div className="button-spinner"></div>
                  Генерация...
                </>
              ) : (
                'Сгенерировать изображение'
              )}
            </button>
          </div>

          <div className="preview-section">
            {isGenerating ? (
              <div className="generating-placeholder">
                <div className="loading-spinner"></div>
                <p>Нейросеть создает ваше изображение...</p>
                <p className="loading-subtitle">Используется DeepAI Text2Image API</p>
                <p className="loading-subtitle">Пожалуйста, подождите 15-45 секунд</p>
              </div>
            ) : generatedImage ? (
              <div className="generated-result">
                <div className="result-header">
                  <h3>Результат генерации</h3>
                  {generationTime > 0 && (
                    <span className="generation-time">За {generationTime} сек.</span>
                  )}
                </div>
                <img
                  src={URL.createObjectURL(generatedImage)}
                  alt="Сгенерированное изображение"
                  className="generated-image"
                />
                <div className="image-actions">
                  <button className="use-image-button" onClick={handleUseImage}>
                    ✅ Использовать это изображение
                  </button>
                  <button className="regenerate-button" onClick={handleRegenerate}>
                    🔄 Сгенерировать заново
                  </button>
                </div>
              </div>
            ) : (
              <div className="empty-preview">
                <div className="preview-icon">🧠</div>
                <p>Здесь появится сгенерированное изображение</p>
                <p className="preview-hint">Введите детальное описание (минимум 10 символов)</p>
                <p className="preview-hint">Выберите стиль для лучшего результата</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const getStyleIcon = (styleId: string): string => {
  const icons: { [key: string]: string } = {
    realistic: '📸',
    anime: '🎌',
    cartoon: '🖌️',
    fantasy: '🧙',
    cyberpunk: '🤖',
    minimalistic: '⚪'
  };
  return icons[styleId] || '🎨';
};

export default ImageGeneratorModal;
