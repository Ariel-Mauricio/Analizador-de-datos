-- Crear tabla para análisis guardados
CREATE TABLE IF NOT EXISTS analysis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  data LONGTEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_created_at (created_at)
);

-- Crear tabla para almacenar datos cargados
CREATE TABLE IF NOT EXISTS datasets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  rows_count INT,
  columns_count INT,
  file_size INT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_uploaded_at (uploaded_at)
);

-- Crear tabla para logs de análisis
CREATE TABLE IF NOT EXISTS analysis_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dataset_id INT,
  analysis_result LONGTEXT,
  processing_time INT,
  status VARCHAR(50),
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (dataset_id) REFERENCES datasets(id),
  INDEX idx_created_at (created_at)
);
