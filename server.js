const express = require('express');
const mysql = require('mysql');
const multer = require('multer');
const path = require('path');
const { exec } = require('child_process');
const fs = require('fs');
const { processSqlFile } = require('./sql_processor');
const ReportGenerator = require('./report_generator');
const app = express();
const port = 3000;

// Logger personalizado
class Logger {
  log(level, message, data = {}) {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${level}: ${message}`, data);
  }
  
  info(msg, data) { this.log('INFO', msg, data); }
  error(msg, data) { this.log('ERROR', msg, data); }
  warn(msg, data) { this.log('WARN', msg, data); }
}

const logger = new Logger();

// Crear carpetas necesarias
const uploadsDir = path.join(__dirname, 'uploads');
const logsDir = path.join(__dirname, 'logs');

[uploadsDir, logsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    logger.info(`Carpeta creada: ${dir}`);
  }
});

// Configurar multer con validaciones
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.csv', '.xlsx', '.xls', '.sql'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Tipo de archivo no permitido: ${ext}`));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }
});

// Middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname)));

// MySQL Connection Pool
const db = mysql.createPool({
  connectionLimit: 10,
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'analizador_datos',
  waitForConnections: true,
  queueLimit: 0
});

logger.info('✓ Pool MySQL configurado');

// Crear tablas
const initializeTables = () => {
  const queries = [
    `CREATE TABLE IF NOT EXISTS datasets (
      id INT AUTO_INCREMENT PRIMARY KEY,
      filename VARCHAR(255),
      original_name VARCHAR(255),
      rows_count INT DEFAULT 0,
      columns_count INT DEFAULT 0,
      file_size INT,
      upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status VARCHAR(50) DEFAULT 'processing',
      KEY idx_upload (upload_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    
    `CREATE TABLE IF NOT EXISTS analysis_results (
      id INT AUTO_INCREMENT PRIMARY KEY,
      dataset_id INT,
      analysis_data LONGTEXT,
      quality_score FLOAT,
      created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      KEY idx_created (created_date),
      KEY idx_dataset (dataset_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`
  ];

  queries.forEach(query => {
    db.query(query, (err) => {
      if (err) logger.error('Error creando tabla', { error: err.message });
    });
  });
};

initializeTables();

// API: Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// API: Subir archivo
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    logger.info('Archivo subido', { filename: req.file.originalname, size: req.file.size });

    const filePath = req.file.path;
    const filename = req.file.filename;
    const originalName = req.file.originalname;
    const ext = path.extname(originalName).toLowerCase();

    // Si es archivo SQL
    if (ext === '.sql') {
      try {
        const dbConfig = {
          host: 'localhost',
          user: 'root',
          password: '',
          database: 'analizador_datos'
        };

        const result = await processSqlFile(filePath, dbConfig);
        fs.unlink(filePath, () => {});

        // Guardar en BD
        db.query(
          'INSERT INTO datasets (filename, original_name, file_size, status) VALUES (?, ?, ?, ?)',
          [filename, originalName, req.file.size, 'completed'],
          (err) => {
            if (err) logger.error('Error guardando en BD', { error: err.message });
          }
        );

        return res.json({
          success: result.success,
          type: 'sql_import',
          executed: result.executed,
          errors: result.errors,
          filename: originalName,
          message: result.message || 'Archivo SQL importado exitosamente'
        });

      } catch (e) {
        fs.unlink(filePath, () => {});
        return res.status(500).json({ success: false, error: e.error || e.message });
      }
    }

    // Si es archivo de datos (CSV, XLSX, XLS)
    db.query(
      'INSERT INTO datasets (filename, original_name, file_size, status) VALUES (?, ?, ?, ?)',
      [filename, originalName, req.file.size, 'processing'],
      (err, results) => {
        if (err) {
          logger.error('Error en BD', { error: err.message });
          fs.unlink(filePath, () => {});
          return res.status(500).json({ success: false, error: 'Error base de datos' });
        }

        const datasetId = results.insertId;
        const pythonPath = '"C:/xampp/htdocs/Analizador de datos/.venv/Scripts/python.exe"';

        // Ejecutar Python con encoding UTF-8
        exec(
          `${pythonPath} data_processor.py "${filePath}"`,
          { cwd: __dirname, timeout: 60000, maxBuffer: 10 * 1024 * 1024, encoding: 'utf8' },
          (error, stdout, stderr) => {
            // Limpiar archivo
            fs.unlink(filePath, () => {});

            if (error) {
              logger.error('Error Python', { error: error.message });
              db.query('UPDATE datasets SET status = ? WHERE id = ?', ['error', datasetId], () => {});
              return res.status(500).json({ success: false, error: 'Error analizando archivo' });
            }

            try {
              const result = JSON.parse(stdout);
              
              if (result.error) {
                throw new Error(result.error);
              }

              // Actualizar dataset
              const rowsCount = result.metadata?.rows || 0;
              const columnsCount = result.metadata?.columns || 0;
              const qualityScore = result.quality?.data_quality_score || 0;

              db.query(
                'UPDATE datasets SET rows_count = ?, columns_count = ?, status = ? WHERE id = ?',
                [rowsCount, columnsCount, 'completed', datasetId],
                () => {}
              );

              // Guardar análisis
              db.query(
                'INSERT INTO analysis_results (dataset_id, analysis_data, quality_score) VALUES (?, ?, ?)',
                [datasetId, JSON.stringify(result), qualityScore],
                () => {}
              );

              logger.info('Análisis completado', { datasetId });

              res.json({
                success: true,
                type: 'data_analysis',
                datasetId,
                ...result
              });

            } catch (e) {
              logger.error('Error parseando', { error: e.message });
              db.query('UPDATE datasets SET status = ? WHERE id = ?', ['error', datasetId], () => {});
              res.status(500).json({ success: false, error: 'Error procesando respuesta' });
            }
          }
        );
      }
    );

  } catch (err) {
    logger.error('Error upload', { error: err.message });
    if (req.file) {
      fs.unlink(req.file.path, () => {});
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

// API: Estadísticas
app.get('/api/stats', (req, res) => {
  db.query(
    `SELECT COUNT(*) as datasets, SUM(rows_count) as rows, AVG(columns_count) as cols FROM datasets`,
    (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      res.json({ success: true, stats: results[0] });
    }
  );
});

// API: Obtener análisis
app.get('/api/analysis/:id', (req, res) => {
  db.query(
    'SELECT * FROM analysis_results WHERE dataset_id = ? ORDER BY created_date DESC LIMIT 1',
    [req.params.id],
    (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (results.length === 0) return res.status(404).json({ success: false, error: 'Not found' });
      res.json({ success: true, data: JSON.parse(results[0].analysis_data) });
    }
  );
});

// API: Conectar a base de datos
app.post('/api/db/connect', (req, res) => {
  try {
    const { dbType, host, port, user, password, database } = req.body;

    if (!dbType || !host || !user || !database) {
      return res.status(400).json({ success: false, error: 'Parámetros requeridos incompletos' });
    }

    let testConnection;

    switch (dbType) {
      case 'mysql':
        testConnection = mysql.createConnection({
          host,
          port: port || 3306,
          user,
          password: password || '',
          database,
          connectTimeout: 5000
        });

        testConnection.connect((err) => {
          if (err) {
            logger.error('MySQL connection failed', { error: err.message });
            return res.status(500).json({ success: false, error: 'No se pudo conectar a MySQL: ' + err.message });
          }

          // Obtener lista de tablas
          testConnection.query('SHOW TABLES', (err, tables) => {
            testConnection.end();
            
            if (err) {
              return res.status(500).json({ success: false, error: err.message });
            }

            res.json({
              success: true,
              dbType: 'mysql',
              database,
              tables: tables.map(t => Object.values(t)[0]),
              message: 'Conexión exitosa'
            });
          });
        });
        break;

      case 'postgresql':
        res.status(501).json({ success: false, error: 'PostgreSQL disponible próximamente' });
        break;

      case 'sqlite':
        res.status(501).json({ success: false, error: 'SQLite disponible próximamente' });
        break;

      default:
        res.status(400).json({ success: false, error: 'Tipo de BD no soportado' });
    }

  } catch (err) {
    logger.error('DB connect error', { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
});

// API: Obtener datos de tabla específica
app.post('/api/db/query', (req, res) => {
  try {
    const { dbType, host, port, user, password, database, table, limit = 100 } = req.body;

    if (dbType !== 'mysql') {
      return res.status(501).json({ success: false, error: 'Solo MySQL soportado actualmente' });
    }

    const connection = mysql.createConnection({
      host,
      port: port || 3306,
      user,
      password: password || '',
      database,
      connectTimeout: 5000
    });

    connection.connect((err) => {
      if (err) {
        return res.status(500).json({ success: false, error: 'Error conexión: ' + err.message });
      }

      // Obtener estructura de tabla
      connection.query(`DESCRIBE ${table}`, (err, columns) => {
        if (err) {
          connection.end();
          return res.status(500).json({ success: false, error: err.message });
        }

        // Obtener datos
        connection.query(`SELECT * FROM ${table} LIMIT ${limit}`, (err, rows) => {
          connection.end();
          
          if (err) {
            return res.status(500).json({ success: false, error: err.message });
          }

          res.json({
            success: true,
            table,
            columns: columns.map(c => c.Field),
            columnTypes: columns.reduce((acc, c) => ({ ...acc, [c.Field]: c.Type }), {}),
            rows: rows.length,
            data: rows
          });
        });
      });
    });

  } catch (err) {
    logger.error('DB query error', { error: err.message });
    res.status(500).json({ success: false, error: err.message });
  }
});

// API: Generar reporte PDF
app.get('/api/reports/pdf/:id', (req, res) => {
  db.query(
    'SELECT analysis_data FROM analysis_results WHERE dataset_id = ? ORDER BY created_date DESC LIMIT 1',
    [req.params.id],
    async (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (results.length === 0) return res.status(404).json({ success: false, error: 'Analysis not found' });

      try {
        const analysisData = JSON.parse(results[0].analysis_data);
        const outputPath = path.join(__dirname, 'reports', `analysis-${req.params.id}-${Date.now()}.pdf`);
        
        // Crear carpeta de reportes si no existe
        if (!fs.existsSync(path.join(__dirname, 'reports'))) {
          fs.mkdirSync(path.join(__dirname, 'reports'), { recursive: true });
        }

        const result = await ReportGenerator.generatePDF(analysisData, outputPath);
        
        // Enviar archivo
        res.download(outputPath, `reporte-${req.params.id}.pdf`, () => {
          // Limpiar archivo después de descargarlo
          setTimeout(() => {
            fs.unlink(outputPath, () => {});
          }, 5000);
        });

        logger.info('PDF generado', { id: req.params.id, path: outputPath });
      } catch (e) {
        logger.error('Error generando PDF', { error: e.message });
        res.status(500).json({ success: false, error: 'Error generando PDF: ' + e.message });
      }
    }
  );
});

// API: Generar reporte Excel
app.get('/api/reports/excel/:id', (req, res) => {
  db.query(
    'SELECT analysis_data FROM analysis_results WHERE dataset_id = ? ORDER BY created_date DESC LIMIT 1',
    [req.params.id],
    async (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (results.length === 0) return res.status(404).json({ success: false, error: 'Analysis not found' });

      try {
        const analysisData = JSON.parse(results[0].analysis_data);
        const outputPath = path.join(__dirname, 'reports', `analysis-${req.params.id}-${Date.now()}.xlsx`);
        
        // Crear carpeta de reportes si no existe
        if (!fs.existsSync(path.join(__dirname, 'reports'))) {
          fs.mkdirSync(path.join(__dirname, 'reports'), { recursive: true });
        }

        const result = await ReportGenerator.generateExcel(analysisData, outputPath);
        
        // Enviar archivo
        res.download(outputPath, `reporte-${req.params.id}.xlsx`, () => {
          // Limpiar archivo después de descargarlo
          setTimeout(() => {
            fs.unlink(outputPath, () => {});
          }, 5000);
        });

        logger.info('Excel generado', { id: req.params.id, path: outputPath });
      } catch (e) {
        logger.error('Error generando Excel', { error: e.message });
        res.status(500).json({ success: false, error: 'Error generando Excel: ' + e.message });
      }
    }
  );
});

// API: Preview HTML reporte
app.get('/api/reports/html/:id', (req, res) => {
  db.query(
    'SELECT analysis_data FROM analysis_results WHERE dataset_id = ? ORDER BY created_date DESC LIMIT 1',
    [req.params.id],
    (err, results) => {
      if (err) return res.status(500).json({ success: false, error: err.message });
      if (results.length === 0) return res.status(404).json({ success: false, error: 'Analysis not found' });

      try {
        const analysisData = JSON.parse(results[0].analysis_data);
        const html = ReportGenerator.generateHTML(analysisData);
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
      } catch (e) {
        logger.error('Error generando HTML', { error: e.message });
        res.status(500).json({ success: false, error: 'Error generando HTML' });
      }
    }
  );
});

// Iniciar servidor
app.listen(port, () => {
  logger.info(`✓ Servidor corriendo en http://localhost:${port}`);
});
