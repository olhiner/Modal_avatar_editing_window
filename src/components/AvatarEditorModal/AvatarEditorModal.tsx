import React, { useState, useRef, useEffect, useCallback } from 'react';
import './AvatarEditorModal.css';

interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface ImageDimensions {
  width: number;
  height: number;
  aspectRatio: number;
}

const AvatarEditorModal: React.FC<{
  imageFile: File;
  onClose: () => void;
  onSave: (croppedImage: Blob) => void;
}> = ({ imageFile, onClose, onSave }) => {
  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<ImageDimensions | null>(null);
  const [cropArea, setCropArea] = useState<CropArea>({ x: 0, y: 0, width: 0, height: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0, cropX: 0, cropY: 0 });
  const [isResizing, setIsResizing] = useState(false);
  const [resizeCorner, setResizeCorner] = useState<'tl' | 'tr' | 'bl' | 'br' | null>(null);
  const [resizeStart, setResizeStart] = useState({ 
    x: 0, 
    y: 0, 
    width: 0, 
    height: 0,
    cropX: 0,
    cropY: 0
  });
  
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);
  
  // Загрузка изображения при монтировании компонента
  useEffect(() => {
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setImageSrc(e.target.result as string);
      }
    };
    reader.readAsDataURL(imageFile);
  }, [imageFile]);
  
  // Установка размеров изображения и начальной области кадра при загрузке
  useEffect(() => {
    if (imageRef.current && imageSrc && containerRef.current) {
      const img = imageRef.current;
      const aspectRatio = img.naturalWidth / img.naturalHeight;
      
      setImageDimensions({
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspectRatio
      });
      
      // Ждем, пока изображение загрузится и отрендерится
      setTimeout(() => {
        if (!imageRef.current || !containerRef.current) return;
        
        const img = imageRef.current;
        const container = containerRef.current;
        
        // Получаем реальные размеры изображения в контейнере
        const imageRect = img.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();
        
        // Вычисляем смещение изображения относительно контейнера
        const imageOffsetX = imageRect.left - containerRect.left;
        const imageOffsetY = imageRect.top - containerRect.top;
        const imageWidth = imageRect.width;
        const imageHeight = imageRect.height;
        
        // Инициализация области кадра (квадратная по умолчанию)
        const cropSize = Math.min(imageWidth * 0.6, imageHeight * 0.6, 200);
        
        setCropArea({
          x: imageOffsetX + (imageWidth - cropSize) / 2,
          y: imageOffsetY + (imageHeight - cropSize) / 2,
          width: cropSize,
          height: cropSize
        });
      }, 100);
    }
  }, [imageSrc]);
  
  // Обработчики событий для перемещения области кадра
  const handleCropMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsDragging(true);
    setDragStart({ 
      x: e.clientX, 
      y: e.clientY,
      cropX: cropArea.x,
      cropY: cropArea.y
    });
  }, [cropArea.x, cropArea.y]);
  
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging && containerRef.current && imageRef.current) {
      const containerRect = containerRef.current.getBoundingClientRect();
      const imageRect = imageRef.current.getBoundingClientRect();
      
      if (!containerRect || !imageRect) return;
      
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      
      let newX = dragStart.cropX + deltaX;
      let newY = dragStart.cropY + deltaY;
      
      // Вычисляем границы изображения относительно контейнера
      const imageOffsetX = imageRect.left - containerRect.left;
      const imageOffsetY = imageRect.top - containerRect.top;
      const imageWidth = imageRect.width;
      const imageHeight = imageRect.height;
      
      // Ограничение перемещения внутри области изображения
      const minX = imageOffsetX;
      const maxX = imageOffsetX + imageWidth - cropArea.width;
      const minY = imageOffsetY;
      const maxY = imageOffsetY + imageHeight - cropArea.height;
      
      newX = Math.max(minX, Math.min(newX, maxX));
      newY = Math.max(minY, Math.min(newY, maxY));
      
      setCropArea(prev => ({ ...prev, x: newX, y: newY }));
    }
  }, [isDragging, dragStart, cropArea.width, cropArea.height]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
    setResizeCorner(null);
  }, []);
  
  // Обработчики событий для изменения размера области кадра
  const handleResizeMouseDown = useCallback((corner: 'tl' | 'tr' | 'bl' | 'br') => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setIsResizing(true);
    setResizeCorner(corner);
    setResizeStart({
      x: e.clientX,
      y: e.clientY,
      width: cropArea.width,
      height: cropArea.height,
      cropX: cropArea.x,
      cropY: cropArea.y
    });
  }, [cropArea.width, cropArea.height, cropArea.x, cropArea.y]);
  
  const handleResizeMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing || !resizeCorner || !containerRef.current || !imageRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const imageRect = imageRef.current.getBoundingClientRect();

    if (!imageRect) return;

    const deltaX = e.clientX - resizeStart.x;
    // deltaY is calculated but not used in this function
    
    // Вычисляем границы изображения относительно контейнера
    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;
    const imageRight = imageOffsetX + imageRect.width;
    const imageBottom = imageOffsetY + imageRect.height;
    
    let newWidth = resizeStart.width;
    let newHeight = resizeStart.height;
    let newX = resizeStart.cropX;
    let newY = resizeStart.cropY;
    
    // Для аватара используем квадратное соотношение сторон (1:1)
    const aspectRatio = 1;
    const minSize = 50;
    
    // Изменение размера в зависимости от угла
    switch (resizeCorner) {
      case 'tl': // Верхний левый
        newWidth = Math.max(minSize, resizeStart.width - deltaX);
        newHeight = newWidth / aspectRatio;
        newX = resizeStart.cropX + (resizeStart.width - newWidth);
        newY = resizeStart.cropY + (resizeStart.height - newHeight);
        break;
      case 'tr': // Верхний правый
        newWidth = Math.max(minSize, resizeStart.width + deltaX);
        newHeight = newWidth / aspectRatio;
        newX = resizeStart.cropX;
        newY = resizeStart.cropY + (resizeStart.height - newHeight);
        break;
      case 'bl': // Нижний левый
        newWidth = Math.max(minSize, resizeStart.width - deltaX);
        newHeight = newWidth / aspectRatio;
        newX = resizeStart.cropX + (resizeStart.width - newWidth);
        newY = resizeStart.cropY;
        break;
      case 'br': // Нижний правый
        newWidth = Math.max(minSize, resizeStart.width + deltaX);
        newHeight = newWidth / aspectRatio;
        newX = resizeStart.cropX;
        newY = resizeStart.cropY;
        break;
    }
    
    // ЖЕСТКОЕ ОГРАНИЧЕНИЕ - не выходить за границы изображения
    // Проверяем и корректируем все стороны
    
    // Левая граница
    if (newX < imageOffsetX) {
      const overflow = imageOffsetX - newX;
      newX = imageOffsetX;
      if (resizeCorner === 'tl' || resizeCorner === 'bl') {
        newWidth -= overflow;
      } else {
        newWidth = Math.min(newWidth, imageRight - newX);
      }
      newHeight = newWidth / aspectRatio;
    }
    
    // Верхняя граница
    if (newY < imageOffsetY) {
      const overflow = imageOffsetY - newY;
      newY = imageOffsetY;
      if (resizeCorner === 'tl' || resizeCorner === 'tr') {
        newHeight -= overflow;
      } else {
        newHeight = Math.min(newHeight, imageBottom - newY);
      }
      newWidth = newHeight * aspectRatio;
    }
    
    // Правая граница
    if (newX + newWidth > imageRight) {
      const overflow = (newX + newWidth) - imageRight;
      if (resizeCorner === 'tr' || resizeCorner === 'br') {
        newWidth -= overflow;
      } else {
        newX = imageRight - newWidth;
      }
      newHeight = newWidth / aspectRatio;
    }
    
    // Нижняя граница
    if (newY + newHeight > imageBottom) {
      const overflow = (newY + newHeight) - imageBottom;
      if (resizeCorner === 'bl' || resizeCorner === 'br') {
        newHeight -= overflow;
      } else {
        newY = imageBottom - newHeight;
      }
      newWidth = newHeight * aspectRatio;
    }
    
    // Гарантируем минимальный размер после всех корректировок
    newWidth = Math.max(minSize, newWidth);
    newHeight = Math.max(minSize, newHeight);
    
    // Финальная проверка границ
    newX = Math.max(imageOffsetX, Math.min(newX, imageRight - newWidth));
    newY = Math.max(imageOffsetY, Math.min(newY, imageBottom - newHeight));
    
    // Гарантируем, что не вышли за границы после всех расчетов
    newWidth = Math.min(newWidth, imageRight - newX);
    newHeight = Math.min(newHeight, imageBottom - newY);
    
    setCropArea({
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight
    });
  }, [isResizing, resizeCorner, resizeStart]);
  
  // Навешивание обработчиков событий
  useEffect(() => {
    if (isDragging || isResizing) {
      document.addEventListener('mousemove', isDragging ? handleMouseMove : handleResizeMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        document.removeEventListener('mousemove', isDragging ? handleMouseMove : handleResizeMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, isResizing, handleMouseMove, handleResizeMouseMove, handleMouseUp]);
  
  // Функция сохранения обрезанного изображения
  const handleSave = useCallback(async () => {
    if (!imageRef.current || !imageDimensions || !containerRef.current) return;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Получаем размеры изображения в контейнере
    const imageRect = imageRef.current.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();
    
    // Вычисляем коэффициенты масштабирования
    const scaleX = imageRef.current.naturalWidth / imageRect.width;
    const scaleY = imageRef.current.naturalHeight / imageRect.height;
    
    // Вычисляем координаты области кадра относительно изображения
    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;
    
    const cropX = (cropArea.x - imageOffsetX) * scaleX;
    const cropY = (cropArea.y - imageOffsetY) * scaleY;
    const cropWidth = cropArea.width * scaleX;
    const cropHeight = cropArea.height * scaleY;
    
    // Устанавливаем размеры холста
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    
    // Рисуем обрезанное изображение на холсте
    ctx.drawImage(
      imageRef.current,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      cropWidth,
      cropHeight
    );
    
    // Преобразуем в Blob с тем же типом, что и исходное изображение
    const mimeType = imageFile.type;
    canvas.toBlob((blob) => {
      if (blob) {
        onSave(blob);
      }
    }, mimeType, 0.95);
  }, [imageRef, imageDimensions, cropArea, imageFile, onSave]);
  
  // Отображение миниатюр
  const renderThumbnail = (shape: 'circle' | 'square') => {
    if (!imageRef.current || !imageDimensions || !containerRef.current) return null;
    
    const thumbnailSize = 100;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    
    canvas.width = thumbnailSize;
    canvas.height = thumbnailSize;
    
    // Получаем размеры изображения в контейнере
    const imageRect = imageRef.current.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();
    
    // Вычисляем коэффициенты масштабирования
    const scaleX = imageRef.current.naturalWidth / imageRect.width;
    const scaleY = imageRef.current.naturalHeight / imageRect.height;
    
    // Вычисляем координаты области кадра относительно изображения
    const imageOffsetX = imageRect.left - containerRect.left;
    const imageOffsetY = imageRect.top - containerRect.top;
    
    const cropX = (cropArea.x - imageOffsetX) * scaleX;
    const cropY = (cropArea.y - imageOffsetY) * scaleY;
    const cropWidth = cropArea.width * scaleX;
    const cropHeight = cropArea.height * scaleY;
    
    // Масштабируем изображение для миниатюры
    const scale = Math.min(thumbnailSize / cropWidth, thumbnailSize / cropHeight);
    const scaledWidth = cropWidth * scale;
    const scaledHeight = cropHeight * scale;
    const offsetX = (thumbnailSize - scaledWidth) / 2;
    const offsetY = (thumbnailSize - scaledHeight) / 2;
    
    // Очистка холста
    ctx.clearRect(0, 0, thumbnailSize, thumbnailSize);
    
    // Рисуем изображение
    ctx.drawImage(
      imageRef.current,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      offsetX,
      offsetY,
      scaledWidth,
      scaledHeight
    );
    
    // Если форма круглая, применяем маску
    if (shape === 'circle') {
      ctx.globalCompositeOperation = 'destination-in';
      ctx.beginPath();
      ctx.arc(thumbnailSize / 2, thumbnailSize / 2, thumbnailSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    
    return <img src={canvas.toDataURL()} alt="Thumbnail" className={`thumbnail ${shape}`} />;
  };
  
  if (!imageSrc) {
    return <div className="avatar-editor-loading">Загрузка изображения...</div>;
  }
  
  return (
    <div className="avatar-editor-modal">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Выбор миниатюры</h2>
          <p>Выбранная миниатюра будет использоваться для отображения внутри платформы</p>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        <div className="editor-container" ref={containerRef}>
          <div className="image-container">
            <img 
              ref={imageRef} 
              src={imageSrc} 
              alt="Original" 
              className="original-image"
            />
            <div 
              ref={cropRef}
              className="crop-area"
              style={{
                left: `${cropArea.x}px`,
                top: `${cropArea.y}px`,
                width: `${cropArea.width}px`,
                height: `${cropArea.height}px`
              }}
            >
              {/* Внутренняя область для перетаскивания */}
              <div 
                className="crop-area-inner"
                onMouseDown={handleCropMouseDown}
                style={{
                  width: '100%',
                  height: '100%',
                  cursor: 'move'
                }}
              ></div>
              
              {/* Угловые маркеры для изменения размера */}
              <div 
                className="resize-handle tl" 
                onMouseDown={handleResizeMouseDown('tl')}
              ></div>
              <div 
                className="resize-handle tr" 
                onMouseDown={handleResizeMouseDown('tr')}
              ></div>
              <div 
                className="resize-handle bl" 
                onMouseDown={handleResizeMouseDown('bl')}
              ></div>
              <div 
                className="resize-handle br" 
                onMouseDown={handleResizeMouseDown('br')}
              ></div>
            </div>
          </div>
          
          <div className="thumbnails-container">
            <div className="thumbnail-wrapper">
              {renderThumbnail('circle')}
              <span>Круглый</span>
            </div>
            <div className="thumbnail-wrapper">
              {renderThumbnail('square')}
              <span>Квадратный</span>
            </div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button className="save-button" onClick={handleSave}>
            Сохранить
          </button>
        </div>
      </div>
    </div>
  );
};

export default AvatarEditorModal;