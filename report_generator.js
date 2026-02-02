const PDFDocument = require('pdfkit');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

class ReportGenerator {
  // Generar PDF
  static generatePDF(analysisData, outputPath) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margin: 40
        });

        const stream = fs.createWriteStream(outputPath);
        doc.pipe(stream);

        // Header
        doc.fontSize(24).font('Helvetica-Bold').text('DataVault Pro', { align: 'center' });
        doc.fontSize(14).text('Informe de Análisis de Datos', { align: 'center' });
        doc.fontSize(10).fillColor('#999').text(`Generado: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown();
        
        doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke('#ddd');
        doc.moveDown();

        // Metadata
        const { metadata = {} } = analysisData;
        doc.fontSize(12).font('Helvetica-Bold').text('Información del Dataset');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Filas: ${metadata.rows || 0}`);
        doc.text(`Columnas: ${metadata.columns || 0}`);
        doc.text(`Nombre de Columnas: ${(metadata.column_names || []).join(', ')}`);
        doc.moveDown();

        // Calidad de datos
        const { quality = {} } = analysisData;
        doc.fontSize(12).font('Helvetica-Bold').text('Calidad de Datos');
        doc.fontSize(10).font('Helvetica');
        
        if (quality.missing_values) {
          doc.text(`Valores Faltantes: ${JSON.stringify(quality.missing_values).substring(0, 100)}...`);
        }
        doc.text(`Duplicados: ${quality.duplicates || 0}`);
        doc.text(`Puntuación de Calidad: ${(quality.data_quality_score * 100).toFixed(2)}%`);
        doc.moveDown();

        // Estadísticas
        const { statistics = {} } = analysisData;
        if (Object.keys(statistics).length > 0) {
          doc.fontSize(12).font('Helvetica-Bold').text('Estadísticas Descriptivas');
          doc.fontSize(10).font('Helvetica');
          
          Object.entries(statistics).slice(0, 5).forEach(([col, stats]) => {
            doc.text(`${col}:`, { underline: true });
            Object.entries(stats).slice(0, 4).forEach(([key, val]) => {
              doc.text(`  ${key}: ${typeof val === 'number' ? val.toFixed(2) : val}`);
            });
          });
        }
        doc.moveDown();

        // Insights
        const { insights = [] } = analysisData;
        if (insights.length > 0) {
          doc.fontSize(12).font('Helvetica-Bold').text('Insights Detectados');
          doc.fontSize(10).font('Helvetica');
          insights.slice(0, 10).forEach(insight => {
            doc.text(`• ${insight}`);
          });
        }
        doc.moveDown();

        // Recomendaciones
        const { recommendations = [] } = analysisData;
        if (recommendations.length > 0) {
          doc.fontSize(12).font('Helvetica-Bold').text('Recomendaciones');
          doc.fontSize(10).font('Helvetica');
          recommendations.slice(0, 10).forEach(rec => {
            doc.text(`• ${rec}`);
          });
        }

        // Footer
        doc.fontSize(9).fillColor('#999');
        doc.text('© 2026 DataVault Pro - Análisis Profesional de Datos', { align: 'center', y: doc.page.height - 40 });

        doc.end();

        stream.on('finish', () => {
          resolve({ success: true, file: outputPath });
        });

        stream.on('error', reject);
      } catch (e) {
        reject(e);
      }
    });
  }

  // Generar Excel
  static generateExcel(analysisData, outputPath) {
    return new Promise((resolve, reject) => {
      try {
        const workbook = XLSX.utils.book_new();

        // Sheet 1: Resumen
        const summaryData = [
          ['DATAVAULT PRO - INFORME DE ANÁLISIS'],
          ['Generado:', new Date().toLocaleString()],
          [''],
          ['INFORMACIÓN DEL DATASET'],
          ['Filas:', analysisData.metadata?.rows || 0],
          ['Columnas:', analysisData.metadata?.columns || 0],
          ['Nombres de Columnas:', (analysisData.metadata?.column_names || []).join(', ')],
          [''],
          ['CALIDAD DE DATOS'],
          ['Duplicados:', analysisData.quality?.duplicates || 0],
          ['Puntuación de Calidad:', analysisData.quality?.data_quality_score || 0],
          ['']
        ];

        const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
        summarySheet['!cols'] = [{ wch: 30 }, { wch: 50 }];
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen');

        // Sheet 2: Estadísticas
        if (Object.keys(analysisData.statistics || {}).length > 0) {
          const statsData = [
            ['Columna', 'Media', 'Desv. Est.', 'Mínimo', 'Máximo', 'Mediana', 'Q25', 'Q75']
          ];

          Object.entries(analysisData.statistics).forEach(([col, stats]) => {
            statsData.push([
              col,
              (stats.mean || '-').toString().substring(0, 10),
              (stats.std || '-').toString().substring(0, 10),
              (stats.min || '-').toString().substring(0, 10),
              (stats.max || '-').toString().substring(0, 10),
              (stats.median || '-').toString().substring(0, 10),
              (stats.q25 || '-').toString().substring(0, 10),
              (stats.q75 || '-').toString().substring(0, 10)
            ]);
          });

          const statsSheet = XLSX.utils.aoa_to_sheet(statsData);
          statsSheet['!cols'] = Array(8).fill({ wch: 15 });
          XLSX.utils.book_append_sheet(workbook, statsSheet, 'Estadísticas');
        }

        // Sheet 3: Insights
        if ((analysisData.insights || []).length > 0) {
          const insightsData = [['Insights Detectados']];
          analysisData.insights.forEach(insight => {
            insightsData.push([insight]);
          });

          const insightsSheet = XLSX.utils.aoa_to_sheet(insightsData);
          insightsSheet['!cols'] = [{ wch: 80 }];
          XLSX.utils.book_append_sheet(workbook, insightsSheet, 'Insights');
        }

        // Sheet 4: Recomendaciones
        if ((analysisData.recommendations || []).length > 0) {
          const recsData = [['Recomendaciones']];
          analysisData.recommendations.forEach(rec => {
            recsData.push([rec]);
          });

          const recsSheet = XLSX.utils.aoa_to_sheet(recsData);
          recsSheet['!cols'] = [{ wch: 80 }];
          XLSX.utils.book_append_sheet(workbook, recsSheet, 'Recomendaciones');
        }

        XLSX.writeFile(workbook, outputPath);
        resolve({ success: true, file: outputPath });
      } catch (e) {
        reject(e);
      }
    });
  }

  // Generar HTML (para vista previa)
  static generateHTML(analysisData) {
    const { metadata = {}, quality = {}, statistics = {}, insights = [], recommendations = [] } = analysisData;

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { background: white; padding: 30px; border-radius: 8px; max-width: 1000px; margin: 0 auto; }
    h1, h2 { color: #667eea; }
    h1 { text-align: center; margin-bottom: 10px; }
    .subtitle { text-align: center; color: #999; margin-bottom: 30px; }
    .section { margin: 30px 0; padding: 20px; background: #f9f9f9; border-left: 4px solid #667eea; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #667eea; color: white; }
    .metric { display: inline-block; margin-right: 30px; }
    .metric-value { font-size: 24px; font-weight: bold; color: #667eea; }
    .metric-label { color: #666; font-size: 14px; }
    ul { list-style-position: inside; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 DataVault Pro</h1>
    <p class="subtitle">Informe de Análisis de Datos - ${new Date().toLocaleString()}</p>

    <div class="section">
      <h2>📋 Información del Dataset</h2>
      <div class="metric">
        <div class="metric-value">${metadata.rows || 0}</div>
        <div class="metric-label">Filas</div>
      </div>
      <div class="metric">
        <div class="metric-value">${metadata.columns || 0}</div>
        <div class="metric-label">Columnas</div>
      </div>
      <p><strong>Columnas:</strong> ${(metadata.column_names || []).join(', ')}</p>
    </div>

    <div class="section">
      <h2>✅ Calidad de Datos</h2>
      <div class="metric">
        <div class="metric-value">${(quality.data_quality_score * 100 || 0).toFixed(1)}%</div>
        <div class="metric-label">Calidad General</div>
      </div>
      <div class="metric">
        <div class="metric-value">${quality.duplicates || 0}</div>
        <div class="metric-label">Duplicados</div>
      </div>
    </div>

    ${Object.keys(statistics).length > 0 ? `
    <div class="section">
      <h2>📈 Estadísticas Descriptivas</h2>
      <table>
        <thead>
          <tr>
            <th>Columna</th>
            <th>Media</th>
            <th>Desv. Est.</th>
            <th>Mín.</th>
            <th>Máx.</th>
            <th>Mediana</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(statistics).slice(0, 10).map(([col, stats]) => `
            <tr>
              <td>${col}</td>
              <td>${(stats.mean || '-').toString().substring(0, 10)}</td>
              <td>${(stats.std || '-').toString().substring(0, 10)}</td>
              <td>${(stats.min || '-').toString().substring(0, 10)}</td>
              <td>${(stats.max || '-').toString().substring(0, 10)}</td>
              <td>${(stats.median || '-').toString().substring(0, 10)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : ''}

    ${insights.length > 0 ? `
    <div class="section">
      <h2>💡 Insights Detectados</h2>
      <ul>
        ${insights.slice(0, 10).map(insight => `<li>${insight}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    ${recommendations.length > 0 ? `
    <div class="section">
      <h2>💬 Recomendaciones</h2>
      <ul>
        ${recommendations.slice(0, 10).map(rec => `<li>${rec}</li>`).join('')}
      </ul>
    </div>
    ` : ''}

    <div style="text-align: center; margin-top: 40px; color: #999; border-top: 1px solid #ddd; padding-top: 20px;">
      <p>© 2026 DataVault Pro - Análisis Profesional de Datos Enterprise</p>
    </div>
  </div>
</body>
</html>
    `;
  }
}

module.exports = ReportGenerator;
