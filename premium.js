// DataVault Pro - Premium JavaScript v2.0
let currentAnalysis = null;
let distributionChart = null;
let typesChart = null;
let charts = {};
let selectedFile = null;
let customCharts = [];
let currentChartType = 'bar';
let rawData = null;

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
  initializeEventListeners();
  loadStats();
  setupDragAndDrop();
  initializeNavigation();
  initializeUploadTabs();
  initializeAdvancedCharts();
});

// Eventos principales
function initializeEventListeners() {
  const fileInput = document.getElementById('file-input');
  const analyzeBtn = document.getElementById('analyze-btn');
  const dropzone = document.getElementById('dropzone');
  const sidebarToggle = document.getElementById('sidebar-toggle');

  if (fileInput) {
    fileInput.addEventListener('change', handleFileSelect);
  }

  if (dropzone) {
    dropzone.addEventListener('drop', handleDrop);
    dropzone.addEventListener('dragover', handleDragOver);
    dropzone.addEventListener('dragleave', handleDragLeave);
  }

  if (sidebarToggle) {
    sidebarToggle.addEventListener('click', toggleSidebar);
  }

  // Cerrar sidebar al hacer click en nav-link en móvil
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const sectionName = link.getAttribute('data-section');
      showSection(null, sectionName);
      if (window.innerWidth < 768) {
        closeSidebar();
      }
    });
  });
}

// Drag and Drop
function handleDragOver(e) {
  e.preventDefault();
  e.stopPropagation();
  document.getElementById('dropzone').classList.add('border-purple-500', 'bg-slate-800');
}

function handleDragLeave(e) {
  e.preventDefault();
  document.getElementById('dropzone').classList.remove('border-purple-500', 'bg-slate-800');
}

function handleDrop(e) {
  e.preventDefault();
  document.getElementById('dropzone').classList.remove('border-purple-500', 'bg-slate-800');
  
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    document.getElementById('file-input').files = files;
    handleFileSelect({ target: { files } });
  }
}

// Seleccionar archivo
function handleFileSelect(e) {
  const file = e.target.files[0];
  if (!file) return;

  // Validar
  const maxSize = 100 * 1024 * 1024; // 100MB
  const allowedExts = ['.csv', '.xlsx', '.xls', '.sql'];

  const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

  if (!allowedExts.includes(ext)) {
    showToast('❌ Tipo de archivo no permitido: ' + ext, 'error');
    return;
  }

  if (file.size > maxSize) {
    showToast('❌ Archivo muy grande (máximo 100MB)', 'error');
    return;
  }

  // Mostrar info
  document.getElementById('file-info').classList.remove('hidden');
  document.getElementById('file-name').textContent = file.name;
  document.getElementById('file-size').textContent = formatFileSize(file.size);
  document.getElementById('analyze-btn').classList.remove('hidden');

  showToast('✓ Archivo seleccionado correctamente', 'success');
}

// Analizar archivo
async function analyzeFile() {
  const fileInput = document.getElementById('file-input');
  const file = fileInput.files[0];

  if (!file) {
    showToast('❌ Selecciona un archivo primero', 'error');
    return;
  }

  showLoadingModal(true);

  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });

    const data = await response.json();

    if (!data.success) {
      showToast(`❌ Error: ${data.error}`, 'error');
      showLoadingModal(false);
      return;
    }

    currentAnalysis = data;
    
    // Actualizar UI
    updateDashboard(data);
    updateStats(data);
    
    // Cerrar modal y mostrar análisis
    showLoadingModal(false);
    showToast('✓ Análisis completado exitosamente', 'success');
    
    // NAVEGAR AUTOMÁTICAMENTE A ANÁLISIS DESPUÉS DE 1 SEGUNDO
    setTimeout(() => {
      showSection(null, 'analysis');
    }, 1000);

  } catch (error) {
    showLoadingModal(false);
    showToast(`❌ Error: ${error.message}`, 'error');
    console.error('Error:', error);
  }
}

// Actualizar Dashboard
function updateDashboard(data) {
  if (!data.metadata) return;

  // Estadísticas principales
  document.getElementById('stat-datasets').textContent = '1';
  document.getElementById('stat-records').textContent = formatNumber(data.metadata.rows);
  document.getElementById('stat-quality').textContent = Math.round((data.quality?.data_quality_score || 0) * 100) + '%';

  // Outliers
  const outliers = data.outliers || {};
  const totalOutliers = Object.values(outliers).reduce((sum, col) => sum + (col.iqr_count || 0), 0);
  document.getElementById('stat-outliers').textContent = totalOutliers;

  // Correlaciones
  const correlations = data.correlations || {};
  const numericCols = data.metadata.numeric_columns || [];
  document.getElementById('stat-correlation').textContent = numericCols.length;

  // Insights
  const insights = data.insights || [];
  document.getElementById('stat-insights').textContent = insights.length;

  // === GRÁFICO DE CALIDAD ===
  createQualityChart(data);

  // === PROBLEMAS DETECTADOS ===
  displayDashboardIssues(data);

  // === TABLA DE DATASETS ===
  displayDatasetsTable(data);

  // Gráfico Distribución
  if (data.charts?.distribution) {
    createDistributionChart(data.charts.distribution);
  }

  // Gráfico Tipos
  if (data.charts?.types) {
    createTypesChart(data.charts.types);
  }

  // Mostrar análisis completo
  displayFullAnalysis(data);
}

// Crear gráfico de calidad
function createQualityChart(data) {
  const quality = data.quality || {};
  const totalCells = (data.metadata.rows || 1) * (data.metadata.columns || 1);
  
  const missing = (quality.total_missing || 0) / totalCells * 100;
  const duplicates = (quality.duplicates || 0) / (data.metadata.rows || 1) * 100;
  const complete = Math.max(0, 100 - missing - duplicates);
  
  const ctx = document.getElementById('quality-chart');
  if (!ctx) return;

  if (window.qualityChart) window.qualityChart.destroy();

  window.qualityChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Completo', 'Duplicados', 'Faltantes'],
      datasets: [{
        data: [complete, duplicates, missing],
        backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
        borderColor: '#1e293b',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { labels: { color: '#cbd5e1', font: { size: 12 } }, position: 'bottom' }
      }
    }
  });
}

// Mostrar problemas detectados
function displayDashboardIssues(data) {
  const issuesEl = document.getElementById('dashboard-issues');
  if (!issuesEl) return;

  const issues = [];
  const quality = data.quality || {};

  if (quality.total_missing > 0) {
    issues.push(`⚠️ ${quality.total_missing} valores faltantes`);
  }
  if (quality.duplicates > 0) {
    issues.push(`⚠️ ${quality.duplicates} filas duplicadas`);
  }
  if (quality.empty_strings > 0) {
    issues.push(`⚠️ ${quality.empty_strings} cadenas vacías`);
  }

  const outliers = data.outliers || {};
  Object.entries(outliers).forEach(([col, info]) => {
    if (info.iqr_count > 0) {
      issues.push(`🔍 Outliers en '${col}': ${info.iqr_count}`);
    }
  });

  if (issues.length === 0) {
    issuesEl.innerHTML = '<p class="text-green-400">✓ Sin problemas detectados</p>';
  } else {
    issuesEl.innerHTML = issues.map(issue => `<p class="text-yellow-400">${issue}</p>`).join('');
  }
}

// Mostrar tabla de datasets
function displayDatasetsTable(data) {
  const tableEl = document.getElementById('dashboard-table-body');
  if (!tableEl) return;

  const metadata = data.metadata || {};
  const quality = data.quality || {};

  const row = `
    <tr class="hover:bg-slate-800 border-b border-slate-700">
      <td class="py-3 px-3">${metadata.column_names ? metadata.column_names[0] || 'Dataset' : 'Dataset'}</td>
      <td class="text-right py-3 px-3 text-green-400">${formatNumber(metadata.rows || 0)}</td>
      <td class="text-right py-3 px-3 text-blue-400">${metadata.columns || 0}</td>
      <td class="text-right py-3 px-3">
        <span class="px-2 py-1 rounded-full text-xs ${quality.data_quality_score > 0.9 ? 'bg-green-900 text-green-300' : 'bg-yellow-900 text-yellow-300'}">
          ${Math.round((quality.data_quality_score || 0) * 100)}%
        </span>
      </td>
      <td class="text-center py-3 px-3">
        <button class="text-purple-400 hover:text-purple-300" onclick="showSection(null, 'analysis')">Ver</button>
      </td>
    </tr>
  `;

  tableEl.innerHTML = row;
}

// Mostrar análisis completo en la sección de análisis
function displayFullAnalysis(data) {
  if (!data.metadata) return;

  currentAnalysis = data;

  // Mostrar container de análisis
  const emptyEl = document.getElementById('analysis-empty');
  const containerEl = document.getElementById('analysis-container');
  const actionsEl = document.getElementById('analysis-actions');
  
  if (emptyEl) emptyEl.classList.add('hidden');
  if (containerEl) containerEl.classList.remove('hidden');
  if (actionsEl) actionsEl.classList.remove('hidden');

  // === DETECCIÓN DE TIPO DE DATASET ===
  const datasetType = detectDatasetType(data.metadata);
  const analysisInfo = getTypeSpecificAnalysis(datasetType);
  
  const typeEl = document.getElementById('ana-dataset-type');
  const titleEl = document.getElementById('ana-dataset-title');
  if (typeEl) typeEl.textContent = datasetType.charAt(0).toUpperCase() + datasetType.slice(1);
  if (titleEl) titleEl.textContent = analysisInfo.title;

  // === INFORMACIÓN DEL DATASET ===
  const { rows, columns, column_names } = data.metadata || {};
  const rowsEl = document.getElementById('ana-rows');
  const colsEl = document.getElementById('ana-cols');
  const cellsEl = document.getElementById('ana-cells');
  const qualEl = document.getElementById('ana-quality');
  
  if (rowsEl) rowsEl.textContent = rows || 0;
  if (colsEl) colsEl.textContent = columns || 0;
  if (cellsEl) cellsEl.textContent = (rows * columns) || 0;
  if (qualEl) qualEl.textContent = Math.round((data.quality?.data_quality_score || 0) * 100) + '%';
  document.getElementById('ana-col-names').textContent = (column_names || []).join(', ');

  // === SUGERENCIAS INTELIGENTES ===
  generateSuggestions(datasetType, analysisInfo);

  // === SELECTOR DE COLUMNAS ===
  generateColumnSelector(data.metadata);
  // === RESTO DEL ANÁLISIS (igual que antes) ===
  
  // === CALIDAD DE DATOS ===
  const { total_missing, duplicates, data_quality_score } = data.quality || {};
  const totalCells = (rows * columns) || 1;
  const missingPct = ((total_missing / totalCells) * 100).toFixed(2);
  const duplicatesPct = ((duplicates / rows) * 100).toFixed(2);

  const missingEl = document.getElementById('ana-missing');
  const missingPctEl = document.getElementById('ana-missing-pct');
  const dupEl = document.getElementById('ana-duplicates');
  const dupPctEl = document.getElementById('ana-duplicates-pct');
  const scoreEl = document.getElementById('ana-score');
  const missingDetailsEl = document.getElementById('ana-missing-details');

  if (missingEl) missingEl.textContent = total_missing || 0;
  if (missingPctEl) missingPctEl.textContent = missingPct + '%';
  if (dupEl) dupEl.textContent = duplicates || 0;
  if (dupPctEl) dupPctEl.textContent = duplicatesPct + '%';
  if (scoreEl) scoreEl.textContent = Math.round((data_quality_score || 0) * 100) + '%';

  // Detalles de valores faltantes
  const missingDetails = data.quality?.missing_by_column || {};
  const missingHTML = Object.entries(missingDetails)
    .filter(([_, count]) => count > 0)
    .map(([col, count]) => {
      const pct = ((count / rows) * 100).toFixed(1);
      return `<div class="flex justify-between items-center"><span>${col}:</span><span class="text-red-400">${count} (${pct}%)</span></div>`;
    }).join('');
  if (missingDetailsEl) missingDetailsEl.innerHTML = missingHTML || '<p class="text-green-400">✓ Sin valores faltantes</p>';

  // === TIPOS DE DATOS ===
  const { numeric_columns, string_columns, datetime_columns } = data.metadata || {};
  const typesList = [
    { label: 'Numéricos', count: numeric_columns?.length || 0, color: '#667eea' },
    { label: 'Texto', count: string_columns?.length || 0, color: '#f093fb' },
    { label: 'Fechas', count: datetime_columns?.length || 0, color: '#4facfe' }
  ];

  const typesHTML = typesList
    .filter(t => t.count > 0)
    .map(t => `<div class="flex items-center justify-between">
      <span style="display: flex; align-items: center; gap: 8px;">
        <span style="width: 12px; height: 12px; background-color: ${t.color}; border-radius: 3px;"></span>
        ${t.label}
      </span>
      <span class="font-bold">${t.count}</span>
    </div>`).join('');
  const typesListEl = document.getElementById('ana-types-list');
  if (typesListEl) typesListEl.innerHTML = typesHTML;

  // Gráfico tipos
  const typeChart = data.charts?.types;
  const typesChartEl = document.getElementById('ana-types-chart');
  if (typeChart && typesChartEl && typesChartEl.offsetWidth > 0) {
    const chartId = 'ana-types-chart-' + Date.now();
    typesChartEl.innerHTML = `<canvas id="${chartId}"></canvas>`;
    
    setTimeout(() => {
      const ctx = document.getElementById(chartId);
      if (ctx) {
        new Chart(ctx, {
          type: 'doughnut',
          data: {
            labels: typeChart.labels || [],
            datasets: [{
              data: typeChart.data || [],
              backgroundColor: ['#667eea', '#f093fb', '#4facfe', '#f5576c'],
              borderColor: '#1e293b',
              borderWidth: 2
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: { labels: { color: '#cbd5e1' }, position: 'bottom' }
            }
          }
        });
      }
    }, 100);
  }

  // === ESTADÍSTICAS DESCRIPTIVAS ===
  const stats = data.statistics || {};
  const statsHTML = Object.entries(stats).slice(0, 10).map(([col, stat]) => `
    <tr class="hover:bg-slate-700">
      <td class="py-3 px-3">${col}</td>
      <td class="text-right">${(stat.mean || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.std || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.min || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.max || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.median || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.q25 || 0).toFixed(2)}</td>
      <td class="text-right">${(stat.q75 || 0).toFixed(2)}</td>
    </tr>
  `).join('');
  const statsTableEl = document.getElementById('ana-stats-table');
  if (statsTableEl) statsTableEl.innerHTML = statsHTML || '<tr><td colspan="8" class="text-center py-4 text-slate-500">Sin datos numéricos</td></tr>';

  // === OUTLIERS ===
  const outliers = data.outliers || {};
  const outliersSecEl = document.getElementById('ana-outliers-section');
  const outliersListEl = document.getElementById('ana-outliers-list');
  
  if (Object.keys(outliers).length > 0 && outliersSecEl && outliersListEl) {
    outliersSecEl.classList.remove('hidden');
    const outliersHTML = Object.entries(outliers).map(([col, info]) => `
      <div class="bg-slate-800 p-4 rounded-lg">
        <div class="flex justify-between items-center">
          <span class="font-semibold text-white">${col}</span>
          <span class="text-yellow-400 font-bold">${info.iqr_count} (${info.iqr_percentage}%)</span>
        </div>
      </div>
    `).join('');
    outliersListEl.innerHTML = outliersHTML;
  }

  // === DISTRIBUCIÓN ===
  const distChartEl = document.getElementById('ana-distribution-chart');
  if (data.charts?.distribution && distChartEl) {
    const distChart = data.charts.distribution;
    const chartId = 'ana-dist-' + Date.now();
    distChartEl.innerHTML = `<canvas id="${chartId}"></canvas>`;
    
    setTimeout(() => {
      const ctx = document.getElementById(chartId);
      if (ctx) {
        new Chart(ctx, {
          type: 'bar',
          data: {
            labels: distChart.labels || [],
            datasets: [{
              label: 'Frecuencia',
              data: distChart.data || [],
              backgroundColor: 'rgba(102, 126, 234, 0.8)',
              borderColor: 'rgba(102, 126, 234, 1)',
              borderWidth: 1,
              borderRadius: 4
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#cbd5e1' } } },
            scales: {
              y: { beginAtZero: true, grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#cbd5e1' } },
              x: { grid: { display: false }, ticks: { color: '#cbd5e1' } }
            }
          }
        });
      }
    }, 100);
  }

  // === INSIGHTS ===
  const insights = data.insights || [];
  const insightSecEl = document.getElementById('ana-insights-section');
  const insightListEl = document.getElementById('ana-insights-list');
  
  if (insights.length > 0 && insightSecEl && insightListEl) {
    insightSecEl.classList.remove('hidden');
    const insightsHTML = insights.map(insight => `
      <div class="bg-slate-800 p-3 rounded-lg text-sm text-slate-300 border-l-4 border-yellow-500">
        ${insight}
      </div>
    `).join('');
    insightListEl.innerHTML = insightsHTML;
  }

  // === RECOMENDACIONES ===
  const recommendations = data.recommendations || [];
  const recSecEl = document.getElementById('ana-recommendations-section');
  const recListEl = document.getElementById('ana-recommendations-list');
  
  if (recommendations.length > 0 && recSecEl && recListEl) {
    recSecEl.classList.remove('hidden');
    const recsHTML = recommendations.map(rec => `
      <div class="bg-slate-800 p-3 rounded-lg text-sm text-slate-300 border-l-4 border-purple-500">
        ✓ ${rec}
      </div>
    `).join('');
    recListEl.innerHTML = recsHTML;
  }

  // === CORRELACIONES ===
  const correlations = data.correlations || {};
  const numericCols = numeric_columns || [];
  const corrSecEl = document.getElementById('ana-correlations-section');
  const corrHeaderEl = document.getElementById('ana-corr-header');
  const corrBodyEl = document.getElementById('ana-corr-body');
  
  if (numericCols.length > 1 && Object.keys(correlations).length > 0 && corrSecEl && corrHeaderEl && corrBodyEl) {
    corrSecEl.classList.remove('hidden');
    
    // Header de tabla de correlaciones
    const headerHTML = '<th class="text-left py-2 px-3">Variable</th>' + 
      numericCols.slice(0, 5).map(col => `<th class="text-right py-2 px-3">${col}</th>`).join('');
    corrHeaderEl.innerHTML = headerHTML;

    // Body de tabla de correlaciones
    const bodyHTML = numericCols.slice(0, 5).map(col => {
      const colCorr = correlations[col] || {};
      const cells = numericCols.slice(0, 5).map(c => {
        const val = colCorr[c] || 0;
        const color = Math.abs(val) > 0.7 ? 'text-green-400' : Math.abs(val) > 0.4 ? 'text-yellow-400' : 'text-slate-300';
        return `<td class="text-right py-2 px-3 ${color}">${val.toFixed(2)}</td>`;
      }).join('');
      return `<tr class="border-b border-slate-700"><td class="py-2 px-3">${col}</td>${cells}</tr>`;
    }).join('');
    corrBodyEl.innerHTML = bodyHTML;
  }

  // === GRÁFICOS AUTO-GENERADOS ===
  setTimeout(() => {
    displayAutogeneratedCharts(data);
    populateChartColumns(data.metadata);
  }, 200);
}

// Descargar PDF
function downloadPDF() {
  if (!currentAnalysis || !currentAnalysis.metadata) {
    showToast('❌ Sin datos para descargar', 'error');
    return;
  }
  // Por ahora usar endpoint de generación
  showToast('⏳ Generando PDF...', 'info');
  // window.location = '/api/reports/pdf/1';
}

// Descargar Excel
function downloadExcel() {
  if (!currentAnalysis || !currentAnalysis.metadata) {
    showToast('❌ Sin datos para descargar', 'error');
    return;
  }
  // Por ahora usar endpoint de generación
  showToast('⏳ Generando Excel...', 'info');
  // window.location = '/api/reports/excel/1';
}

// Gráfico de distribución
function createDistributionChart(data) {
  const ctx = document.getElementById('distribution-chart');
  if (!ctx) return;

  if (distributionChart) distributionChart.destroy();

  distributionChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: data.labels || [],
      datasets: [{
        label: 'Frecuencia',
        data: data.data || [],
        backgroundColor: 'rgba(102, 126, 234, 0.7)',
        borderColor: 'rgba(102, 126, 234, 1)',
        borderWidth: 1,
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, labels: { color: '#cbd5e1' } }
      },
      scales: {
        y: { 
          beginAtZero: true,
          grid: { color: 'rgba(255, 255, 255, 0.1)' },
          ticks: { color: '#94a3b8' }
        },
        x: { grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#94a3b8' } }
      }
    }
  });
}

// Gráfico de tipos
function createTypesChart(data) {
  const ctx = document.getElementById('types-chart');
  if (!ctx) return;

  if (typesChart) typesChart.destroy();

  typesChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: data.labels || [],
      datasets: [{
        data: data.data || [],
        backgroundColor: [
          'rgba(102, 126, 234, 0.7)',
          'rgba(118, 75, 162, 0.7)',
          'rgba(200, 100, 200, 0.7)',
          'rgba(100, 150, 200, 0.7)'
        ],
        borderColor: ['rgba(102, 126, 234, 1)', 'rgba(118, 75, 162, 1)', 'rgba(200, 100, 200, 1)', 'rgba(100, 150, 200, 1)'],
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: '#cbd5e1' } }
      }
    }
  });
}

// Actualizar estadísticas
function updateStats(data) {
  fetch('/api/stats')
    .then(r => r.json())
    .then(result => {
      if (result.success && result.stats) {
        const stats = result.stats;
        document.getElementById('stat-datasets').textContent = stats.datasets || 0;
        document.getElementById('stat-records').textContent = formatNumber(stats.rows || 0);
      }
    })
    .catch(e => console.error('Error cargar stats:', e));
}

// Cargar estadísticas iniciales
function loadStats() {
  fetch('/api/stats')
    .then(r => r.json())
    .then(result => {
      if (result.success && result.stats) {
        const stats = result.stats;
        document.getElementById('stat-datasets').textContent = stats.datasets || 0;
        document.getElementById('stat-records').textContent = formatNumber(stats.rows || 0);
        document.getElementById('stat-quality').textContent = Math.round((stats.quality_score || 0)) + '%';
      }
    })
    .catch(e => console.error('Error:', e));
}

// Navegación
function initializeNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const section = link.getAttribute('data-section');
      showSection(e, section);
    });
  });
}

function showSection(e, sectionName) {
  // Ocultar todas las secciones
  document.querySelectorAll('.section').forEach(section => {
    section.classList.add('hidden');
  });

  // Mostrar sección seleccionada
  const section = document.getElementById(sectionName);
  if (section) {
    section.classList.remove('hidden');
  }

  // Actualizar nav
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
  });
  document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
}

// Modal de carga
function showLoadingModal(show) {
  const modal = document.getElementById('loading-modal');
  if (show) {
    modal.classList.add('active');
  } else {
    modal.classList.remove('active');
  }
}

// Toast notifications
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let bgColor = 'border-blue-500';
  if (type === 'error') bgColor = 'border-red-500';
  if (type === 'success') bgColor = 'border-green-500';
  if (type === 'warning') bgColor = 'border-yellow-500';

  toast.className = `toast ${bgColor}`;
  toast.textContent = message;
  
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease-in';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Setup drag and drop
function setupDragAndDrop() {
  // Ya configurado en initializeEventListeners
}

// Sidebar toggle
function toggleSidebar() {
  const sidebar = document.querySelector('.sidebar');
  sidebar.classList.toggle('active');
}

function closeSidebar() {
  const sidebar = document.querySelector('.sidebar');
  sidebar.classList.remove('active');
}

// Reset file
function resetFile() {
  document.getElementById('file-input').value = '';
  document.getElementById('file-info').classList.add('hidden');
  document.getElementById('analyze-btn').classList.add('hidden');
  selectedFile = null;
  showToast('✓ Archivo eliminado', 'info');
}

// TAB: Upload Tabs
function initializeUploadTabs() {
  const tabs = document.querySelectorAll('.upload-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.getAttribute('data-tab');
      
      // Actualizar tabs activos
      tabs.forEach(t => {
        t.classList.remove('active', 'border-purple-500', 'text-white');
        t.classList.add('border-transparent', 'text-slate-400');
      });
      tab.classList.add('active', 'border-purple-500', 'text-white');
      tab.classList.remove('border-transparent', 'text-slate-400');
      
      // Mostrar/ocultar contenido
      document.querySelectorAll('.upload-tab-content').forEach(content => {
        content.classList.add('hidden');
      });
      document.getElementById(`tab-${tabName}`).classList.remove('hidden');
    });
  });
}

// Conectar a Base de Datos
async function connectDatabase() {
  const dbType = document.getElementById('db-type').value;
  const host = document.getElementById('db-host').value;
  const port = document.getElementById('db-port').value;
  const user = document.getElementById('db-user').value;
  const password = document.getElementById('db-password').value;
  const database = document.getElementById('db-database').value;

  if (!host || !user || !database) {
    showToast('❌ Completa todos los campos requeridos', 'error');
    return;
  }

  showLoadingModal(true);

  try {
    const response = await fetch('/api/db/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dbType, host, port, user, password, database })
    });

    const data = await response.json();
    showLoadingModal(false);

    if (data.success) {
      showToast('✓ Conexión exitosa', 'success');
      
      // Mostrar lista de tablas
      const tablesList = document.getElementById('tables-list');
      const dbTablesEl = document.getElementById('db-tables');
      
      if (tablesList) {
        tablesList.innerHTML = data.tables.map(table => 
          `<button class="block w-full text-left p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition" 
                   onclick="loadTableData('${table}')">
            <i class="fas fa-table"></i> ${table}
          </button>`
        ).join('');
      }
      
      if (dbTablesEl) dbTablesEl.classList.remove('hidden');
    } else {
      showToast('❌ ' + (data.error || 'Error conectando'), 'error');
    }
  } catch (err) {
    showLoadingModal(false);
    showToast('❌ Error: ' + err.message, 'error');
  }
}

// Cargar datos de tabla
async function loadTableData(tableName) {
  const dbType = document.getElementById('db-type').value;
  const host = document.getElementById('db-host').value;
  const port = document.getElementById('db-port').value;
  const user = document.getElementById('db-user').value;
  const password = document.getElementById('db-password').value;
  const database = document.getElementById('db-database').value;

  showLoadingModal(true);

  try {
    const response = await fetch('/api/db/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dbType, host, port, user, password, database, table: tableName, limit: 100 })
    });

    const data = await response.json();
    showLoadingModal(false);

    if (data.success) {
      showToast(`✓ Cargados ${data.rows} registros de ${tableName}`, 'success');
      
      // Guardar en BD y mostrar en dashboard
      // TODO: Actualizar dashboard con datos de tabla
    } else {
      showToast('❌ ' + (data.error || 'Error cargando tabla'), 'error');
    }
  } catch (err) {
    showLoadingModal(false);
    showToast('❌ Error: ' + err.message, 'error');
  }
}

// === FUNCIONES DE ANÁLISIS INTELIGENTE ===

// Detectar tipo de dataset automáticamente
function detectDatasetType(metadata) {
  const columnNames = (metadata.column_names || []).map(n => n.toLowerCase());
  const allColumns = columnNames.join(' ');

  const patterns = {
    sales: ['venta', 'sold', 'price', 'amount', 'revenue', 'total', 'product', 'customer', 'date', 'qty', 'cantidad'],
    employees: ['employee', 'empleado', 'salary', 'salario', 'department', 'departamento', 'hire', 'position', 'puesto'],
    customers: ['customer', 'cliente', 'email', 'phone', 'address', 'ciudad', 'country', 'pais'],
    products: ['product', 'producto', 'category', 'categoria', 'stock', 'sku', 'brand', 'marca'],
    inventory: ['stock', 'inventario', 'warehouse', 'almacén', 'location', 'quantity'],
    financial: ['income', 'ingresos', 'expense', 'gasto', 'balance', 'profit', 'ganancia', 'cost']
  };

  let scores = {};
  for (const [type, keywords] of Object.entries(patterns)) {
    scores[type] = keywords.filter(k => allColumns.includes(k)).length;
  }

  const detected = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  return detected[0][0] || 'generic';
}

// Obtener análisis específico por tipo
function getTypeSpecificAnalysis(datasetType) {
  const analyses = {
    sales: {
      title: '💰 Análisis de Ventas',
      icon: '💰'
    },
    employees: {
      title: '👥 Análisis de Recursos Humanos',
      icon: '👥'
    },
    customers: {
      title: '🎯 Análisis de Clientes',
      icon: '🎯'
    },
    products: {
      title: '📦 Análisis de Productos',
      icon: '📦'
    },
    inventory: {
      title: '📊 Análisis de Inventario',
      icon: '📊'
    },
    financial: {
      title: '💹 Análisis Financiero',
      icon: '💹'
    }
  };

  return analyses[datasetType] || { title: '📈 Análisis General', icon: '📈' };
}

// Generar sugerencias de análisis
function generateSuggestions(datasetType, analysisInfo) {
  const suggestions = {
    sales: [
      { icon: '💰', text: 'Top productos más vendidos', action: 'top_products' },
      { icon: '📈', text: 'Tendencia de ventas', action: 'sales_trend' },
      { icon: '🎯', text: 'Clientes top por ingresos', action: 'top_customers' },
      { icon: '📊', text: 'Ticket promedio', action: 'avg_ticket' }
    ],
    employees: [
      { icon: '👥', text: 'Empleados por departamento', action: 'dept_dist' },
      { icon: '💵', text: 'Análisis salarial', action: 'salary_analysis' },
      { icon: '📅', text: 'Antigüedad del personal', action: 'tenure' },
      { icon: '🔍', text: 'Análisis de edad', action: 'age_analysis' }
    ],
    customers: [
      { icon: '🌍', text: 'Clientes por región', action: 'regional' },
      { icon: '📞', text: 'Calidad de contacto', action: 'contact_quality' },
      { icon: '💬', text: 'Clientes activos', action: 'active_status' }
    ],
    products: [
      { icon: '🏆', text: 'Productos mejor valorados', action: 'top_rated' },
      { icon: '💲', text: 'Análisis de precios', action: 'price_analysis' },
      { icon: '📦', text: 'Stock por categoría', action: 'stock_by_cat' }
    ],
    generic: [
      { icon: '📊', text: 'Resumen estadístico', action: 'summary' },
      { icon: '⚠️', text: 'Detectar anomalías', action: 'anomalies' }
    ]
  };

  const items = suggestions[datasetType] || suggestions.generic;
  const html = items.map(item => `
    <button class="p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm transition text-left border-l-4 border-purple-500" 
      onclick="applySuggestion('${item.action}')">
      <span class="text-lg">${item.icon}</span>
      <div class="font-semibold mt-1 text-xs">${item.text}</div>
    </button>
  `).join('');

  const suggestionsEl = document.getElementById('ana-suggestions-list');
  if (suggestionsEl) suggestionsEl.innerHTML = html;
}

// Generar selector de columnas
function generateColumnSelector(metadata) {
  const allCols = metadata.column_names || [];
  const numericCols = metadata.numeric_columns || [];

  const html = allCols.slice(0, 12).map(col => {
    const isNumeric = numericCols.includes(col);
    return `
      <button class="px-3 py-2 rounded text-xs font-semibold bg-slate-800 hover:bg-purple-600 text-white transition col-chart-selector" 
        data-column="${col}" onclick="selectChartColumn(this)" ${!isNumeric ? 'disabled style="opacity:0.5"' : ''}>
        ${col.substring(0, 15)}
      </button>
    `;
  }).join('');

  const colButtonsEl = document.getElementById('ana-col-buttons');
  if (colButtonsEl) colButtonsEl.innerHTML = html;
}

// Generar gráfico personalizado
function generateCustomChart() {
  const selectedBtn = document.querySelector('.col-chart-selector.active');
  if (!selectedBtn) {
    showToast('❌ Selecciona una columna primero', 'error');
    return;
  }

  const colName = selectedBtn.dataset.column;
  const chartType = document.getElementById('ana-chart-type').value;

  showToast(`✓ Generando gráfico de ${colName}`, 'success');

  // Mostrar sección de gráfico personalizado
  const customSecEl = document.getElementById('ana-custom-chart-section');
  const customChartEl = document.getElementById('ana-custom-chart');
  
  if (customSecEl) customSecEl.classList.remove('hidden');
  if (customChartEl) customChartEl.innerHTML = '<canvas id="custom-chart"></canvas>';

  // Simular generación de gráfico
  setTimeout(() => {
    const ctx = document.getElementById('custom-chart');
    if (ctx && currentAnalysis) {
      const stats = currentAnalysis.statistics[colName] || {};
      
      new Chart(ctx, {
        type: chartType,
        data: {
          labels: ['Valor 1', 'Valor 2', 'Valor 3', 'Valor 4', 'Valor 5'],
          datasets: [{
            label: colName,
            data: [10, 25, 15, 30, 20],
            backgroundColor: ['#667eea', '#f093fb', '#4facfe', '#f5576c', '#ffd89b'],
            borderColor: '#1e293b',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: '#cbd5e1' } }
          },
          scales: chartType !== 'pie' && chartType !== 'doughnut' ? {
            y: { grid: { color: 'rgba(255, 255, 255, 0.1)' }, ticks: { color: '#cbd5e1' } },
            x: { grid: { display: false }, ticks: { color: '#cbd5e1' } }
          } : {}
        }
      });
    }
  }, 300);
}

// Aplicar sugerencia de análisis
function applySuggestion(action) {
  showToast(`✓ Aplicando sugerencia: ${action}`, 'success');
  // Aquí se implementarían diferentes análisis según la acción
}

// Utilidades
function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}

// ==================== GRÁFICOS AVANZADOS ====================

function initializeAdvancedCharts() {
  // Botones de tipo de gráfico
  document.querySelectorAll('.chart-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.chart-type-btn').forEach(b => b.classList.remove('bg-purple-600'));
      btn.classList.add('bg-purple-600');
      currentChartType = btn.dataset.type;
    });
  });

  // Botón para agregar gráfico
  const generateBtn = document.getElementById('generateChartBtn');
  if (generateBtn) {
    generateBtn.addEventListener('click', generateAndAddChart);
  }

  // Botón para refrescar
  const refreshBtn = document.getElementById('refreshChartsBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', refreshAllCharts);
  }

  // Botón para limpiar
  const clearBtn = document.getElementById('clearChartsBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', clearAllCharts);
  }
}

function populateChartColumns(metadata) {
  const columnXSelect = document.getElementById('chartColumnX');
  const columnYSelect = document.getElementById('chartColumnY');
  
  if (!columnXSelect || !columnYSelect) {
    console.warn('Selectores de columnas no encontrados');
    return;
  }

  // Limpiar opciones
  columnXSelect.innerHTML = '<option>Seleccionar...</option>';
  columnYSelect.innerHTML = '<option>Ninguna</option>';

  // Agregar todas las columnas a X
  const columns = metadata.column_names || [];
  columns.forEach(col => {
    columnXSelect.appendChild(new Option(col, col));
  });

  // Agregar columnas numéricas a Y
  const numericCols = metadata.numeric_columns || [];
  numericCols.forEach(col => {
    columnYSelect.appendChild(new Option(col, col));
  });
}

function generateAndAddChart() {
  const columnX = document.getElementById('chartColumnX')?.value;
  const columnY = document.getElementById('chartColumnY')?.value;

  if (!columnX || columnX === 'Seleccionar...') {
    showToast('⚠️ Selecciona una columna X', 'warning');
    return;
  }

  if (!currentAnalysis) {
    showToast('⚠️ Primero realiza un análisis', 'error');
    return;
  }

  try {
    const chartId = `chart-${Date.now()}`;
    const container = document.getElementById('chartsContainer');
    
    // Crear contenedor para el gráfico
    const chartWrapper = document.createElement('div');
    chartWrapper.className = 'bg-slate-800 rounded-lg p-4 border border-slate-700 relative';
    chartWrapper.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <h4 class="font-semibold">${columnX}${columnY && columnY !== 'Ninguna' ? ` vs ${columnY}` : ''}</h4>
        <button class="text-red-400 hover:text-red-600 text-lg" onclick="removeChart('${chartId}')">✕</button>
      </div>
      <canvas id="${chartId}" style="max-height: 250px;"></canvas>
    `;
    container.appendChild(chartWrapper);

    // Generar datos del gráfico
    const chartData = generateChartDataFromAnalysis(columnX, columnY);
    
    // Crear gráfico
    const ctx = document.getElementById(chartId).getContext('2d');
    const config = buildChartConfig(currentChartType, chartData);
    
    const newChart = new Chart(ctx, config);
    charts[chartId] = { chart: newChart, type: currentChartType, columnX, columnY };
    customCharts.push(chartId);

    showToast(`✓ Gráfico agregado: ${currentChartType}`, 'success');
  } catch (e) {
    console.error('Error generando gráfico:', e);
    showToast('❌ Error al generar gráfico: ' + e.message, 'error');
  }
}

function generateChartDataFromAnalysis(columnX, columnY) {
  const stats = currentAnalysis.statistics || {};
  const typeDistribution = currentAnalysis.type_distribution || {};
  
  // Datos para diferentes tipos de gráficos
  let labels = [];
  let data = [];

  if (columnX in stats) {
    // Datos de una columna numérica
    const colStats = stats[columnX];
    labels = ['Min', 'Q25', 'Media', 'Q75', 'Max'];
    data = [colStats.min, colStats.q25, colStats.mean, colStats.q75, colStats.max];
  } else {
    // Información general
    labels = Object.keys(typeDistribution);
    data = Object.values(typeDistribution);
  }

  return { labels, data };
}

function buildChartConfig(type, data) {
  const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];
  const baseConfig = {
    type: type,
    data: {
      labels: data.labels,
      datasets: [{
        label: 'Datos',
        data: data.data,
        backgroundColor: colors,
        borderColor: colors[0],
        borderWidth: 1,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: { display: type !== 'scatter' }
      }
    }
  };

  return baseConfig;
}

function removeChart(chartId) {
  if (charts[chartId]) {
    charts[chartId].chart.destroy();
    delete charts[chartId];
  }
  const element = document.getElementById(chartId)?.parentElement;
  if (element) element.remove();
  customCharts = customCharts.filter(id => id !== chartId);
  showToast('Gráfico eliminado', 'info');
}

function refreshAllCharts() {
  customCharts.forEach(chartId => {
    if (charts[chartId]) {
      charts[chartId].chart.update();
    }
  });
  showToast('✓ Gráficos refrescados', 'success');
}

function clearAllCharts() {
  customCharts.forEach(chartId => {
    if (charts[chartId]) {
      charts[chartId].chart.destroy();
      delete charts[chartId];
    }
    const element = document.getElementById(chartId)?.parentElement;
    if (element) element.remove();
  });
  customCharts = [];
  showToast('🗑️ Todos los gráficos eliminados', 'info');
}

function displayAutogeneratedCharts(analysisData) {
  const container = document.getElementById('ana-generated-charts');
  if (!container) {
    console.warn('Contenedor de gráficos no encontrado');
    return;
  }
  
  container.innerHTML = '';
  const charts_data = analysisData.charts || {};
  let chartsCreated = 0;

  Object.entries(charts_data).forEach(([key, chartData], idx) => {
    if (!chartData || !chartData.type) return;

    try {
      const chartId = `autogen-${idx}`;
      const chartDiv = document.createElement('div');
      chartDiv.className = 'bg-slate-800 rounded-lg p-4 border border-slate-700';
      chartDiv.innerHTML = `
        <h4 class="font-semibold mb-2">${getChartTitle(chartData)}</h4>
        <canvas id="${chartId}" style="max-height: 250px;"></canvas>
      `;
      container.appendChild(chartDiv);

      setTimeout(() => {
        const ctx = document.getElementById(chartId);
        if (ctx) {
          const config = buildAutoChartConfig(chartData);
          new Chart(ctx, config);
          chartsCreated++;
        }
      }, 50 * idx);
    } catch (e) {
      console.error('Error creando gráfico:', e);
    }
  });
}

function getChartTitle(chartData) {
  const titles = {
    'histogram': '📊 Distribución',
    'boxplot': '📦 Box Plot',
    'scatter': '🔵 Dispersión',
    'pie': '🥧 Proporción',
    'doughnut': '⭕ Dona',
    'line': '📈 Series Temporales'
  };
  return titles[chartData.type] || chartData.type;
}

function buildAutoChartConfig(chartData) {
  const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#f59e0b'];

  if (chartData.type === 'histogram') {
    return {
      type: 'bar',
      data: {
        labels: chartData.labels || [],
        datasets: [{
          label: chartData.column || 'Frecuencia',
          data: chartData.data || [],
          backgroundColor: '#8b5cf6',
          borderColor: '#7c3aed',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } }
      }
    };
  } else if (chartData.type === 'pie' || chartData.type === 'doughnut') {
    return {
      type: chartData.type,
      data: {
        labels: chartData.labels || [],
        datasets: [{
          data: chartData.data || [],
          backgroundColor: colors
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } }
      }
    };
  } else if (chartData.type === 'scatter') {
    const scatterPoints = (chartData.data || []).map(([x, y]) => ({ x, y }));
    return {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Datos',
          data: scatterPoints,
          backgroundColor: '#8b5cf6',
          borderColor: '#7c3aed'
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } }
      }
    };
  }

  return {
    type: 'line',
    data: {
      labels: chartData.labels || [],
      datasets: [{
        label: 'Valores',
        data: chartData.data || [],
        borderColor: '#8b5cf6',
        backgroundColor: 'rgba(139, 92, 246, 0.1)',
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } }
    }
  };
}

