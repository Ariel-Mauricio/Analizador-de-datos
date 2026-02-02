# 🚀 DataVault Pro - Analizador Inteligente de Datos

<div align="center">

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Python](https://img.shields.io/badge/Python-3.12+-blue.svg)](https://python.org/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-orange.svg)](https://mysql.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Análisis de datos profesional con IA y visualizaciones avanzadas**

[🎯 Demo](#-demo) • [⚡ Características](#-características) • [🛠️ Instalación](#️-instalación) • [📊 Uso](#-uso) • [🤖 IA Features](#-inteligencia-artificial)

</div>

## 📋 Descripción

**DataVault Pro** es una plataforma completa de análisis de datos que utiliza **Inteligencia Artificial** para detectar automáticamente patrones, generar insights y crear visualizaciones interactivas. Construido con Node.js, Python y tecnologías modernas web.

### ✨ Lo que hace especial a DataVault Pro:

- 🤖 **Detección automática de tipo de dataset** (ventas, empleados, productos, etc.)
- 📊 **Generación inteligente de gráficos** basada en el contenido
- 🔍 **Detección avanzada de outliers** (IQR + Z-score)
- 📈 **Análisis estadístico completo** (correlaciones, asimetría, curtosis)
- 💡 **Insights automáticos** generados por IA
- 🎨 **Dashboard interactivo** con múltiples visualizaciones

## 🎯 Demo

![DataVault Pro Dashboard](https://via.placeholder.com/800x400/1e293b/ffffff?text=DataVault+Pro+Dashboard)

*Dashboard principal con métricas en tiempo real y visualizaciones interactivas*

## ⚡ Características

### 🧠 Inteligencia Artificial
- **Detección automática de tipo de dataset** (9 categorías)
- **Generación de insights** basada en patrones detectados
- **Recomendaciones inteligentes** específicas por tipo de datos
- **Análisis adaptativo** según el contenido del archivo

### 📊 Análisis Avanzado
- **Estadísticas descriptivas completas** (media, mediana, desviación, etc.)
- **Detección de outliers** con métodos IQR y Z-score
- **Matriz de correlaciones** de Pearson
- **Análisis temporal** para columnas de fechas
- **Métricas de calidad de datos** (completitud, duplicados)

### 🎨 Visualizaciones
- **8+ tipos de gráficos**: Barras, líneas, pasteles, dispersión, radar, burbujas, área, dona
- **Panel de gráficos personalizable** - Crear múltiples visualizaciones
- **Gráficos auto-generados** basados en tipo de datos
- **Dashboard interactivo** con métricas en tiempo real

### 🔧 Formatos Soportados
- **CSV** - Archivos de valores separados por comas
- **Excel** - Archivos .xlsx y .xls
- **SQL** - Archivos de consultas SQL
- **Bases de datos** - Conexión directa MySQL, PostgreSQL

### 📱 Interfaz Moderna
- **Responsive Design** - Funciona en móviles, tablets y desktop
- **Dark Theme** con efectos glassmorphism
- **Navegación intuitiva** con sidebar colapsible
- **Toast notifications** y modales de carga

## 🛠️ Instalación

### Prerrequisitos
```bash
- Node.js 18+ 
- Python 3.12+
- MySQL 8.0+
- Git
```

### 1️⃣ Clonar el repositorio
```bash
git clone https://github.com/Ariel-Mauricio/Analizador-de-datos.git
cd Analizador-de-datos
```

### 2️⃣ Instalar dependencias Node.js
```bash
npm install
```

### 3️⃣ Configurar entorno Python
```bash
python -m venv .venv
.venv\Scripts\activate  # Windows
source .venv/bin/activate  # Linux/Mac

pip install pandas numpy scipy
```

### 4️⃣ Configurar base de datos
```sql
CREATE DATABASE analizador_datos;
USE analizador_datos;

CREATE TABLE datasets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    filename VARCHAR(255),
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    rows INT,
    columns INT,
    file_size BIGINT
);

CREATE TABLE analysis_results (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dataset_id INT,
    analysis_data LONGTEXT,
    quality_score DECIMAL(5,4),
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    KEY idx_dataset_id (dataset_id),
    KEY idx_created_date (created_date)
);
```

### 5️⃣ Iniciar el servidor
```bash
node server.js
```

🎉 **¡Listo!** Abre http://localhost:3000

## 📊 Uso

### 1. **Cargar Datos**
- Arrastra archivos CSV/Excel al área de carga
- O conecta directamente a tu base de datos
- Formatos soportados: CSV, XLSX, XLS, SQL

### 2. **Análisis Automático**
- El sistema detecta automáticamente el tipo de dataset
- Genera estadísticas completas en segundos
- Identifica problemas de calidad y outliers

### 3. **Visualizaciones**
- Ve gráficos auto-generados en el dashboard
- Crea gráficos personalizados con el panel avanzado
- Explora correlaciones y patrones

### 4. **Insights IA**
- Revisa los insights generados automáticamente
- Sigue las recomendaciones específicas
- Exporta reportes en PDF/Excel

## 🤖 Inteligencia Artificial

### Detección de Tipo de Dataset
DataVault Pro utiliza **algoritmos de pattern matching** para identificar automáticamente el tipo de dataset:

```python
# Tipos detectados automáticamente:
- 💰 Sales (ventas)
- 👥 Employees (empleados) 
- 🛒 Customers (clientes)
- 📦 Products (productos)
- 📊 Financial (financiero)
- 🎯 Marketing (marketing)
- 🏥 Health (salud)
- 🎓 Education (educación)
- 📋 Inventory (inventario)
```

### Generación de Insights
Cada análisis incluye **insights inteligentes**:
- Detección de alta variabilidad
- Identificación de asimetría significativa
- Alertas de calidad de datos
- Recomendaciones de limpieza

### Motor de Recomendaciones
- **Recomendaciones específicas** por tipo de dataset
- **Sugerencias de análisis** basadas en contenido
- **Alertas proactivas** sobre problemas potenciales

## 🏗️ Arquitectura

```
DataVault Pro/
├── 🌐 Frontend (Vanilla JS + Tailwind)
│   ├── index.html          # UI principal
│   ├── premium.js          # Lógica de aplicación
│   └── intelligent_analyzer.js  # IA frontend
│
├── 🚀 Backend (Node.js + Express)  
│   ├── server.js           # Servidor principal
│   ├── sql_processor.js    # Procesador SQL
│   └── report_generator.js # Generador reportes
│
├── 🧠 IA Engine (Python)
│   └── data_processor.py   # Motor de análisis IA
│
├── 📊 Database (MySQL)
│   ├── datasets           # Metadatos archivos
│   └── analysis_results   # Resultados análisis
│
└── 📁 Assets
    ├── sample_sales.csv    # Datos ejemplo
    └── sample_employees.csv
```

## 🔧 Tecnologías

### Backend
- **Node.js 18+** - Runtime del servidor
- **Express 4.18** - Framework web
- **MySQL** - Base de datos principal
- **Multer** - Carga de archivos
- **Child Process** - Ejecución Python

### Frontend  
- **Vanilla JavaScript** - Sin frameworks pesados
- **Chart.js 4.4** - Visualizaciones interactivas
- **Tailwind CSS 3** - Estilos utilitarios
- **Font Awesome 6** - Iconografía

### IA & Análisis
- **Python 3.12** - Motor de análisis
- **Pandas 2.x** - Manipulación de datos  
- **NumPy** - Computación numérica
- **SciPy** - Estadísticas avanzadas

## 📈 Roadmap

### v2.0 (Próximamente)
- [ ] 🤖 Modelos ML para predicciones
- [ ] 📱 Progressive Web App (PWA)
- [ ] 🔒 Sistema de autenticación
- [ ] 📊 Más tipos de visualizaciones
- [ ] 🌐 API REST completa

### v1.5 (En desarrollo)
- [ ] 📤 Exportación avanzada (PDF, Excel)
- [ ] 🎨 Temas personalizables
- [ ] 📋 Historial de análisis
- [ ] 🔍 Búsqueda avanzada

## 👥 Contribuir

¡Las contribuciones son bienvenidas!

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver [LICENSE](LICENSE) para detalles.

## 🤝 Soporte

¿Tienes preguntas? ¡Estamos aquí para ayudar!

- 📧 **Email**: [contacto@datavault.pro](mailto:contacto@datavault.pro)
- 💬 **Issues**: [GitHub Issues](https://github.com/Ariel-Mauricio/Analizador-de-datos/issues)
- 📖 **Docs**: [Documentación completa](https://github.com/Ariel-Mauricio/Analizador-de-datos/wiki)

---

<div align="center">

**⭐ Si te gusta este proyecto, ¡dale una estrella! ⭐**

Hecho con ❤️ por [Ariel Mauricio](https://github.com/Ariel-Mauricio)

</div>