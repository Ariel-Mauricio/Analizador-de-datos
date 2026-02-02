// interactive_filters.js - Editor de filtros tipo Power BI

class InteractiveFilters {
  constructor(analysisData) {
    this.data = analysisData;
    this.selectedColumns = [];
    this.filters = {};
    this.chartConfigs = {};
  }

  // Crear panel de filtros
  createFilterPanel() {
    const { metadata, statistics } = this.data;
    const numericCols = metadata.numeric_columns || [];
    const stringCols = metadata.string_columns || [];

    let html = `
      <div class="glass rounded-xl p-6 border border-slate-700">
        <h3 class="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <i class="fas fa-sliders-h"></i> Configurar Análisis
        </h3>
        
        <!-- Seleccionar Columnas -->
        <div class="mb-6">
          <label class="block text-white font-semibold mb-3">📊 Columnas para Análisis</label>
          <div class="grid grid-cols-2 gap-3">
            ${numericCols.map((col, i) => `
              <label class="flex items-center gap-2 p-2 rounded hover:bg-slate-700 cursor-pointer">
                <input type="checkbox" class="col-selector" value="${col}" checked>
                <span class="text-slate-300 text-sm">${col}</span>
              </label>
            `).join('')}
          </div>
        </div>

        <!-- Filtros Numéricos -->
        ${numericCols.length > 0 ? `
          <div class="mb-6">
            <label class="block text-white font-semibold mb-3">🔢 Filtros Numéricos</label>
            <div class="space-y-4">
              ${numericCols.slice(0, 3).map(col => {
                const stats = statistics[col] || {};
                const min = Math.floor(stats.min || 0);
                const max = Math.ceil(stats.max || 100);
                return `
                  <div>
                    <label class="text-slate-300 text-sm">${col}</label>
                    <div class="flex gap-2 items-center mt-1">
                      <input type="number" class="col-filter numeric-filter" data-column="${col}" data-type="min" 
                        value="${min}" placeholder="Mín" class="w-20 bg-slate-800 border border-slate-600 text-white rounded px-2 py-1 text-sm">
                      <span class="text-slate-500">-</span>
                      <input type="number" class="col-filter numeric-filter" data-column="${col}" data-type="max" 
                        value="${max}" placeholder="Máx" class="w-20 bg-slate-800 border border-slate-600 text-white rounded px-2 py-1 text-sm">
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Opciones de Gráficos -->
        <div class="mb-6">
          <label class="block text-white font-semibold mb-3">📈 Tipo de Gráfico</label>
          <select id="chart-type-selector" class="w-full bg-slate-800 border border-slate-600 text-white rounded px-3 py-2">
            <option value="bar">📊 Barras</option>
            <option value="line">📈 Línea</option>
            <option value="pie">🥧 Pastel</option>
            <option value="scatter">⚫ Dispersión</option>
            <option value="doughnut">🍩 Anillo</option>
          </select>
        </div>

        <!-- Botones de Acción -->
        <div class="flex gap-2">
          <button class="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold flex items-center justify-center gap-2" onclick="applyFilters()">
            <i class="fas fa-check"></i> Aplicar
          </button>
          <button class="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-semibold flex items-center justify-center gap-2" onclick="resetFilters()">
            <i class="fas fa-undo"></i> Reiniciar
          </button>
        </div>
      </div>
    `;

    return html;
  }

  // Crear selector de columnas para gráfico
  createColumnSelector() {
    const { metadata } = this.data;
    const allCols = metadata.column_names || [];

    return `
      <div class="glass rounded-xl p-4 border border-slate-700 mb-6">
        <label class="block text-white font-semibold mb-2 text-sm">
          <i class="fas fa-columns"></i> Selecciona columnas para graficar
        </label>
        <div class="grid grid-cols-3 gap-2">
          ${allCols.slice(0, 8).map(col => `
            <button class="px-3 py-2 rounded text-xs font-semibold bg-slate-800 hover:bg-purple-600 text-white transition col-chart-selector" 
              data-column="${col}" onclick="selectChartColumn(this)">
              ${col}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Crear sugerencias de análisis
  createSuggestionsPanel(datasetType) {
    const suggestions = {
      sales: [
        { icon: '💰', text: 'Top 10 productos más vendidos', action: 'suggest_top_products' },
        { icon: '📈', text: 'Tendencia de ventas por mes', action: 'suggest_sales_trend' },
        { icon: '🎯', text: 'Clientes top por ingresos', action: 'suggest_top_customers' },
        { icon: '📊', text: 'Ticket promedio por período', action: 'suggest_avg_ticket' }
      ],
      employees: [
        { icon: '👥', text: 'Empleados por departamento', action: 'suggest_dept_dist' },
        { icon: '💵', text: 'Salario promedio por puesto', action: 'suggest_salary_analysis' },
        { icon: '📅', text: 'Antigüedad del personal', action: 'suggest_tenure' },
        { icon: '🔍', text: 'Análisis de edad', action: 'suggest_age_analysis' }
      ],
      customers: [
        { icon: '🌍', text: 'Clientes por región', action: 'suggest_regional' },
        { icon: '📞', text: 'Calidad de contacto', action: 'suggest_contact_quality' },
        { icon: '💬', text: 'Clientes activos vs inactivos', action: 'suggest_active_status' }
      ],
      generic: [
        { icon: '📊', text: 'Resumen estadístico', action: 'suggest_summary' },
        { icon: '⚠️', text: 'Detectar anomalías', action: 'suggest_anomalies' }
      ]
    };

    const items = suggestions[datasetType] || suggestions.generic;

    return `
      <div class="glass rounded-xl p-6 border border-slate-700">
        <h3 class="text-lg font-bold text-white mb-4">
          <i class="fas fa-lightbulb"></i> Análisis Sugeridos
        </h3>
        <div class="grid grid-cols-2 gap-3">
          ${items.map(item => `
            <button class="p-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm transition text-left" 
              onclick="applySuggestion('${item.action}')">
              <span class="text-lg">${item.icon}</span>
              <div class="font-semibold mt-1">${item.text}</div>
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }
}

// Funciones globales para interactuar con filtros
function applyFilters() {
  showToast('✓ Filtros aplicados', 'success');
  // Actualizar gráficos según filtros
}

function resetFilters() {
  document.querySelectorAll('.col-selector').forEach(el => el.checked = true);
  document.querySelectorAll('.numeric-filter').forEach(el => el.value = '');
  showToast('✓ Filtros reiniciados', 'info');
}

function selectChartColumn(btn) {
  document.querySelectorAll('.col-chart-selector').forEach(b => b.classList.remove('bg-purple-600'));
  btn.classList.add('bg-purple-600');
  showToast('✓ Columna seleccionada: ' + btn.dataset.column, 'success');
}

function applySuggestion(action) {
  showToast('✓ Aplicando: ' + action, 'success');
  // Aplicar análisis sugerido
}
