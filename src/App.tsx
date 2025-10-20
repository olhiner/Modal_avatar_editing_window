import React, { useState } from 'react';
import './App.css';
import ImageUploader from './components/ImageUploader/ImageUploader';
import AvatarEditorModal from './components/AvatarEditorModal/AvatarEditorModal';
import ImageGeneratorModal from './components/ImageGeneratorModal/ImageGeneratorModal';

function App() {
  const [showEditor, setShowEditor] = useState<boolean>(false);
  const [showGenerator, setShowGenerator] = useState<boolean>(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);

  const handleImageSelect = (imageFile: File) => {
    setSelectedImage(imageFile);
    setShowEditor(true);
  };

  const handleGenerateImage = (generatedImage: File) => {
    setSelectedImage(generatedImage);
    setShowGenerator(false);
    setShowEditor(true);
  };

  const handleSave = (croppedImage: Blob) => {
    const url = URL.createObjectURL(croppedImage);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'avatar.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowEditor(false);
  };

  const handleClose = () => {
    setShowEditor(false);
  };

  const handleCloseGenerator = () => {
    setShowGenerator(false);
  };

  return (
    <div className="App">
      {!showEditor && !showGenerator ? (
        <div className="main-container">
          {/* Левая секция - Редактор аватара */}
          <div className="editor-section">
            <h2 className="section-title">Редактор аватара</h2>
            <p className="section-subtitle">
              Загрузите существующее фото и создайте идеальный аватар с помощью нашего редактора
            </p>
            <div className="image-uploader-container">
              <ImageUploader onImageSelect={handleImageSelect} />
            </div>
          </div>

          {/* Правая секция - Создание аватара */}
          <div className="creation-section">
            <h2 className="section-title">Генератор аватара</h2>
            <p className="section-subtitle">
              Создайте уникальный аватар с помощью искусственного интеллекта по вашему описанию
            </p>
            <div className="generator-option" onClick={() => setShowGenerator(true)}>
              <div className="generator-icon">✨</div>
              <h3>Создать AI-аватар</h3>
              <p>Опишите желаемый образ и ИИ создаст уникальное изображение специально для вас</p>
              <button className="generator-button">Создать аватар</button>
            </div>
          </div>
        </div>
      ) : showGenerator ? (
        <ImageGeneratorModal
          onGenerate={handleGenerateImage}
          onClose={handleCloseGenerator}
        />
      ) : (
        selectedImage && (
          <AvatarEditorModal
            imageFile={selectedImage}
            onClose={handleClose}
            onSave={handleSave}
          />
        )
      )}
    </div>
  );
}

export default App;
