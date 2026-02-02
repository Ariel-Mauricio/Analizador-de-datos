// intelligent_analyzer.js - Análisis inteligente y adaptativo

class IntelligentAnalyzer {
  // Detectar tipo de dataset
  static detectDatasetType(metadata) {
    const columnNames = (metadata.column_names || []).map(n => n.toLowerCase());
    const allColumns = columnNames.join(' ');

    // Patrones para detectar tipos
    const patterns = {
      sales: ['venta', 'sold', 'price', 'amount', 'revenue', 'total', 'product', 'customer', 'date', 'qty', 'cantidad'],
      employees: ['employee', 'empleado', 'salary', 'salario', 'department', 'departamento', 'hire', 'contratación', 'position', 'puesto'],
      customers: ['customer', 'cliente', 'email', 'phone', 'address', 'ciudad', 'country', 'pais'],
      products: ['product', 'producto', 'category', 'categoria', 'price', 'stock', 'sku', 'brand', 'marca'],
      inventory: ['stock', 'inventario', 'warehouse', 'almacén', 'location', 'quantity', 'cantidad'],
      financial: ['income', 'ingresos', 'expense', 'gasto', 'balance', 'profit', 'ganancia', 'cost', 'costo'],
      events: ['date', 'time', 'event', 'evento', 'attendees', 'location', 'duration'],
      marketing: ['campaign', 'campaña', 'clicks', 'conversions', 'impression', 'ctr', 'roi']
    };

    let scores = {};
    for (const [type, keywords] of Object.entries(patterns)) {
      scores[type] = keywords.filter(k => allColumns.includes(k)).length;
    }

    const detected = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return detected[0][0] || 'generic';
  }

  // Generar análisis específico por tipo
  static generateTypeSpecificAnalysis(datasetType, data) {
    const analyses = {
      sales: {
        title: '💰 Análisis de Ventas',
        metrics: ['total_sales', 'avg_sale', 'top_products', 'sales_by_date', 'customer_revenue'],
        recommendations: [
          'Identifica los productos más vendidos',
          'Analiza tendencia de ventas por período',
          'Calcula ticket promedio por cliente',
          'Detecta estacionalidad',
          'Identifica mejores clientes por ingresos'
        ]
      },
      employees: {
        title: '👥 Análisis de Recursos Humanos',
        metrics: ['headcount', 'avg_salary', 'department_distribution', 'tenure', 'salary_by_department'],
        recommendations: [
          'Distribuye empleados por departamento',
          'Analiza estructura salarial',
          'Calcula años de antigüedad promedio',
          'Identifica departamentos críticos',
          'Compara salarios por posición'
        ]
      },
      customers: {
        title: '🎯 Análisis de Clientes',
        metrics: ['total_customers', 'customer_locations', 'customer_segments', 'contact_info_quality'],
        recommendations: [
          'Segmenta clientes por región',
          'Identifica clientes activos vs inactivos',
          'Analiza calidad de contacto',
          'Detecta concentración geográfica',
          'Identifica mercados principales'
        ]
      },
      products: {
        title: '📦 Análisis de Productos',
        metrics: ['total_products', 'by_category', 'price_distribution', 'stock_status', 'performance'],
        recommendations: [
          'Distribuye productos por categoría',
          'Analiza rango de precios',
          'Evalúa niveles de stock',
          'Identifica productos sin stock',
          'Compara precios por categoría'
        ]
      },
      inventory: {
        title: '📊 Análisis de Inventario',
        metrics: ['total_items', 'stock_value', 'by_location', 'low_stock', 'overstocked'],
        recommendations: [
          'Identifica items con bajo stock',
          'Detecta sobre-stock',
          'Distribuye inventario por ubicación',
          'Calcula valor total de inventario',
          'Alerta de reorden necesario'
        ]
      },
      financial: {
        title: '💹 Análisis Financiero',
        metrics: ['total_income', 'total_expense', 'profit_loss', 'ratios', 'trends'],
        recommendations: [
          'Calcula margen de ganancia',
          'Analiza proporción ingresos/gastos',
          'Identifica áreas de mayor gasto',
          'Proyecta tendencias',
          'Detecta anomalías financieras'
        ]
      },
      generic: {
        title: '📈 Análisis General',
        metrics: [],
        recommendations: []
      }
    };

    return analyses[datasetType] || analyses.generic;
  }

  // Sugerir columnas interesantes para análisis
  static suggestColumns(metadata, datasetType) {
    const columnNames = metadata.column_names || [];
    const numericCols = metadata.numeric_columns || [];
    const stringCols = metadata.string_columns || [];

    let suggestions = [];

    // Por tipo de dataset
    if (datasetType === 'sales') {
      suggestions = numericCols.filter(c => {
        const cn = c.toLowerCase();
        return cn.includes('price') || cn.includes('amount') || cn.includes('qty') || cn.includes('cantidad') || cn.includes('total');
      });
    } else if (datasetType === 'employees') {
      suggestions = numericCols.filter(c => {
        const cn = c.toLowerCase();
        return cn.includes('salary') || cn.includes('salary') || cn.includes('age') || cn.includes('edad');
      });
    } else {
      // Para genéricos, sugerir las primeras columnas numéricas
      suggestions = numericCols.slice(0, 5);
    }

    return suggestions.length > 0 ? suggestions : numericCols.slice(0, 3);
  }

  // Sugerir tipo de gráfico por columna
  static suggestChartType(columnName, values, datasetType) {
    const cn = columnName.toLowerCase();
    const uniqueCount = new Set(values).size;
    const valueCount = values.length;
    const uniqueRatio = uniqueCount / valueCount;

    // Si tiene pocas valores únicos, usar categorías
    if (uniqueCount < 20 && uniqueRatio < 0.5) {
      return 'pie'; // o 'doughnut'
    }
    // Si es temporal
    if (cn.includes('date') || cn.includes('month') || cn.includes('year')) {
      return 'line';
    }
    // Si tiene muchos valores únicos
    if (uniqueCount > 50) {
      return 'scatter';
    }
    // Default
    return 'bar';
  }
}

module.exports = IntelligentAnalyzer;
