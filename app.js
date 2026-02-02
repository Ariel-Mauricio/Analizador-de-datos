// Variables globales
let currentAnalysis = null;
let distributionChart = null;
let typesChart = null;

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
  const fileInput = document.getElementById('file-input');
  const uploadBtn = document.getElementById('upload-btn');
  const dropzone = document.getElementById('dropzone');

  uploadBtn.addEventListener('click', handleFileUpload);
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      uploadBtn.disabled = false;
      uploadBtn.textContent = '✓ Archivo seleccionado. Haz clic para analizar';
    }
  });

  // Drag and drop
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('bg-purple-100');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('bg-purple-100');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('bg-purple-100');
    if (e.dataTransfer.files.length > 0) {
      fileInput.files = e.dataTransfer.files;
      const event = new Event('change', { bubbles: true });
      fileInput.dispatchEvent(event);
    }
  });
});

// Función para cargar y procesar archivos
async function handleFileUpload() {
  const fileInput = document.getElementById('file-input');
  const file = fileInput.files[0];

  if (!file) {
    alert('Por favor selecciona un archivo');
    return;
  }

  // Mostrar loading
  document.getElementById('upload').classList.add('hidden');
  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('insights').classList.add('hidden');

  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch('/upload', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    if (data.error) {
      throw new Error(data.error);
    }

    // Guardar análisis
    currentAnalysis = data;

    // Actualizar dashboard
    displayDashboard(data);
    displayInsights(data);

    // Mostrar dashboard
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('dashboard').classList.remove('hidden');
    document.getElementById('insights').classList.remove('hidden');

  } catch (error) {
    document.getElementById('loading').classList.add('hidden');
    document.getElementById('upload').classList.remove('hidden');
    alert('Error procesando archivo: ' + error.message);
    console.error('Error:', error);
  }
}

// Función para mostrar el dashboard
function displayDashboard(data) {
  // Actualizar estadísticas
  document.getElementById('columns-count').textContent = data.metadata.columns;
  document.getElementById('rows-count').textContent = data.metadata.rows;
  document.getElementById('missing-count').textContent = data.quality.total_missing;
  document.getElementById('duplicates-count').textContent = data.quality.duplicates;

  // Gráfico de distribución
  if (data.charts.distribution) {
    const ctx = document.getElementById('distribution-chart').getContext('2d');
    if (distributionChart) {
      distributionChart.destroy();
    }
    distributionChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.charts.distribution.labels,
        datasets: [{
          label: 'Frecuencia',
          data: data.charts.distribution.data,
          backgroundColor: 'rgba(102, 126, 234, 0.6)',
          borderColor: 'rgba(102, 126, 234, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { display: true }
        },
        scales: {
          y: { beginAtZero: true }
        }
      }
    });
  }

  // Gráfico de tipos de datos
  if (data.charts.types) {
    const ctx = document.getElementById('types-chart').getContext('2d');
    if (typesChart) {
      typesChart.destroy();
    }
    typesChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.charts.types.labels,
        datasets: [{
          data: data.charts.types.data,
          backgroundColor: [
            'rgba(102, 126, 234, 0.7)',
            'rgba(118, 75, 162, 0.7)',
            'rgba(200, 100, 200, 0.7)'
          ],
          borderColor: [
            'rgba(102, 126, 234, 1)',
            'rgba(118, 75, 162, 1)',
            'rgba(200, 100, 200, 1)'
          ],
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'bottom' }
        }
      }
    });
  }

  // Métricas de calidad
  const qualityContainer = document.getElementById('quality-metrics');
  qualityContainer.innerHTML = '';

  const metrics = [
    { label: 'Calidad General', value: data.quality.data_quality_score, color: 'text-green-600' },
    { label: 'Completitud', value: (100 - (data.quality.total_missing / (data.metadata.rows * data.metadata.columns) * 100)).toFixed(1), color: 'text-blue-600' }
  ];

  metrics.forEach(metric => {
    const div = document.createElement('div');
    div.className = 'mb-4';
    div.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <span class="font-semibold">${metric.label}</span>
        <span class="${metric.color} font-bold">${metric.value}%</span>
      </div>
      <div class="w-full bg-gray-200 rounded-full h-3">
        <div class="bg-gradient-to-r from-purple-500 to-purple-700 h-3 rounded-full" style="width: ${metric.value}%"></div>
      </div>
    `;
    qualityContainer.appendChild(div);
  });
}

// Función para mostrar insights
function displayInsights(data) {
  const insightsContainer = document.getElementById('insights-container');
  insightsContainer.innerHTML = '';

  // Insights
  const insightsSection = document.createElement('div');
  insightsSection.className = 'bg-white rounded-xl shadow-md p-6 card-hover';
  insightsSection.innerHTML = '<h3 class="text-xl font-bold text-gray-800 mb-4"><i class="fas fa-brain text-purple-600 mr-2"></i>Insights Automáticos</h3>';
  
  const insightsList = document.createElement('ul');
  insightsList.className = 'space-y-3';
  
  data.insights.forEach(insight => {
    const li = document.createElement('li');
    li.className = 'flex items-start p-3 bg-gray-50 rounded-lg';
    li.innerHTML = `
      <span class="mr-3">${insight.includes('⚠️') ? '⚠️' : insight.includes('✓') ? '✓' : '📊'}</span>
      <span class="text-gray-700">${insight}</span>
    `;
    insightsList.appendChild(li);
  });
  
  insightsSection.appendChild(insightsList);
  insightsContainer.appendChild(insightsSection);

  // Recomendaciones
  if (data.recommendations.length > 0) {
    const recomSection = document.createElement('div');
    recomSection.className = 'bg-white rounded-xl shadow-md p-6 card-hover';
    recomSection.innerHTML = '<h3 class="text-xl font-bold text-gray-800 mb-4"><i class="fas fa-thumbs-up text-blue-600 mr-2"></i>Recomendaciones</h3>';
    
    const recomList = document.createElement('ul');
    recomList.className = 'space-y-2';
    
    data.recommendations.forEach(rec => {
      const li = document.createElement('li');
      li.className = 'flex items-center p-2 bg-blue-50 rounded-lg';
      li.innerHTML = `
        <i class="fas fa-check-circle text-blue-600 mr-3"></i>
        <span class="text-gray-700">${rec}</span>
      `;
      recomList.appendChild(li);
    });
    
    recomSection.appendChild(recomList);
    insightsContainer.appendChild(recomSection);
  }

  // Columnas detectadas
  const columnsSection = document.createElement('div');
  columnsSection.className = 'bg-white rounded-xl shadow-md p-6 card-hover';
  columnsSection.innerHTML = '<h3 class="text-xl font-bold text-gray-800 mb-4"><i class="fas fa-list text-green-600 mr-2"></i>Columnas Detectadas</h3>';
  
  const columnsList = document.createElement('div');
  columnsList.className = 'grid grid-cols-1 md:grid-cols-2 gap-4';
  
  data.metadata.column_names.forEach((col, idx) => {
    const colType = data.metadata.column_types[col];
    let icon = '📝';
    if (colType.includes('int') || colType.includes('float')) {
      icon = '🔢';
    } else if (colType.includes('object')) {
      icon = '📄';
    } else if (colType.includes('datetime')) {
      icon = '📅';
    }
    
    const div = document.createElement('div');
    div.className = 'bg-gray-50 p-4 rounded-lg border-l-4 border-purple-500';
    div.innerHTML = `
      <div class="font-semibold text-gray-800">${icon} ${col}</div>
      <div class="text-sm text-gray-600 mt-1">${colType}</div>
    `;
    columnsList.appendChild(div);
  });
  
  columnsSection.appendChild(columnsList);
  insightsContainer.appendChild(columnsSection);
}
