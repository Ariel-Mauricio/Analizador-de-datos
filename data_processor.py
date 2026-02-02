#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
DataVault Pro - Advanced Data Analysis Engine
Análisis inteligente y adaptativo para cualquier tipo de dataset
"""

import pandas as pd
import numpy as np
import sys
import json
import os
import warnings
from datetime import datetime
import io
from scipy import stats as scipy_stats

# Configurar stdout para UTF-8
if sys.stdout.encoding != 'utf-8':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

warnings.filterwarnings('ignore')

class AdvancedDataAnalyzer:
    """Analizador de datos avanzado y adaptativo"""
    
    def __init__(self, file_path):
        self.file_path = file_path
        self.data = None
        self.metadata = {}
        self.analysis_results = {}
        self.load_data()
    
    def load_data(self):
        """Cargar datos del archivo"""
        try:
            if self.file_path.endswith('.csv'):
                self.data = pd.read_csv(self.file_path)
            elif self.file_path.endswith(('.xlsx', '.xls')):
                self.data = pd.read_excel(self.file_path)
            else:
                raise ValueError("Formato no soportado")
            
            if self.data.empty:
                raise ValueError("El archivo está vacío")
        except Exception as e:
            raise Exception(f"Error cargando datos: {str(e)}")
    
    def analyze(self):
        """Ejecutar análisis completo"""
        try:
            self.analyze_basic_info()
            self.analyze_data_quality()
            self.analyze_data_types()
            self.analyze_statistics()
            self.analyze_advanced()
            self.detect_dataset_type()
            self.generate_charts()
            self.generate_insights()
            self.generate_recommendations()
            
            return self.format_output()
        except Exception as e:
            return self.error_output(str(e))
    
    def analyze_basic_info(self):
        """Información básica del dataset"""
        rows, cols = self.data.shape
        self.metadata = {
            'rows': int(rows),
            'columns': int(cols),
            'column_names': list(self.data.columns),
            'column_types': {col: str(self.data[col].dtype) for col in self.data.columns},
            'memory_usage': float(self.data.memory_usage(deep=True).sum() / 1024**2),
            'processed_at': datetime.now().isoformat()
        }
    
    def analyze_data_quality(self):
        """Análisis profundo de calidad"""
        rows = self.data.shape[0]
        
        missing_values = self.data.isnull().sum().to_dict()
        missing_percentage = ((self.data.isnull().sum() / rows * 100).round(2)).to_dict()
        total_missing = int(self.data.isnull().sum().sum())
        
        duplicates = int(self.data.duplicated().sum())
        duplicate_cols = []
        for col in self.data.columns:
            dup_count = self.data[col].duplicated().sum()
            if dup_count > 0:
                duplicate_cols.append({
                    'column': col,
                    'duplicates': int(dup_count),
                    'percentage': float(round(dup_count / rows * 100, 2))
                })
        
        uniqueness = {}
        for col in self.data.columns:
            unique_count = self.data[col].nunique()
            uniqueness[col] = {
                'unique_count': int(unique_count),
                'unique_ratio': float(round(unique_count / rows * 100, 2))
            }
        
        empty_strings = int((self.data == '').sum().sum())
        
        completeness = (1 - (total_missing / (rows * self.data.shape[1]))) * 100
        uniqueness_score = (1 - (duplicates / rows)) * 100 if rows > 0 else 100
        data_quality_score = (completeness + uniqueness_score) / 2
        
        self.analysis_results['quality'] = {
            'total_missing': total_missing,
            'missing_by_column': missing_values,
            'missing_percentage': missing_percentage,
            'duplicates': duplicates,
            'duplicate_details': duplicate_cols,
            'empty_strings': empty_strings,
            'uniqueness': uniqueness,
            'completeness_score': round(completeness, 2),
            'uniqueness_score': round(uniqueness_score, 2),
            'data_quality_score': round(data_quality_score / 100, 4)
        }
    
    def analyze_data_types(self):
        """Análisis de tipos de datos"""
        numeric_cols = []
        string_cols = []
        datetime_cols = []
        boolean_cols = []
        
        for col in self.data.columns:
            dtype_str = str(self.data[col].dtype)
            
            if 'int' in dtype_str or 'float' in dtype_str:
                numeric_cols.append(col)
            elif 'bool' in dtype_str:
                boolean_cols.append(col)
            elif 'datetime' in dtype_str:
                datetime_cols.append(col)
            elif 'object' in dtype_str or 'string' in dtype_str:
                # Intentar detectar si es una columna de fechas
                try:
                    pd.to_datetime(self.data[col].dropna().head(5))
                    datetime_cols.append(col)
                except:
                    string_cols.append(col)
            else:
                string_cols.append(col)
        
        self.metadata['numeric_columns'] = numeric_cols
        self.metadata['string_columns'] = string_cols
        self.metadata['datetime_columns'] = datetime_cols
        self.metadata['boolean_columns'] = boolean_cols
        
        type_distribution = {
            'Numericos': len(numeric_cols),
            'Texto': len(string_cols),
            'Fechas': len(datetime_cols),
            'Booleanos': len(boolean_cols),
            'Otros': len(self.data.columns) - len(numeric_cols) - len(string_cols) - len(datetime_cols) - len(boolean_cols)
        }
        
        self.analysis_results['type_distribution'] = type_distribution
    
    def analyze_statistics(self):
        """Estadísticas descriptivas avanzadas"""
        numeric_cols = self.metadata.get('numeric_columns', [])
        stats_dict = {}
        
        for col in numeric_cols:
            col_data = self.data[col].dropna()
            
            if len(col_data) > 0:
                stats_dict[col] = {
                    'mean': float(col_data.mean()),
                    'median': float(col_data.median()),
                    'std': float(col_data.std()),
                    'var': float(col_data.var()),
                    'min': float(col_data.min()),
                    'max': float(col_data.max()),
                    'q25': float(col_data.quantile(0.25)),
                    'q75': float(col_data.quantile(0.75)),
                    'iqr': float(col_data.quantile(0.75) - col_data.quantile(0.25)),
                    'skewness': float(col_data.skew()),
                    'kurtosis': float(col_data.kurtosis()),
                    'count': int(col_data.count()),
                    'null_count': int(self.data[col].isnull().sum())
                }
        
        self.analysis_results['statistics'] = stats_dict
    
    def analyze_advanced(self):
        """Análisis avanzado: correlaciones, outliers, patrones"""
        numeric_cols = self.metadata.get('numeric_columns', [])
        
        if len(numeric_cols) > 1:
            try:
                corr_matrix = self.data[numeric_cols].corr()
                self.analysis_results['correlations'] = corr_matrix.to_dict()
            except:
                self.analysis_results['correlations'] = {}
        
        outliers_info = {}
        for col in numeric_cols[:10]:
            try:
                Q1 = float(self.data[col].quantile(0.25))
                Q3 = float(self.data[col].quantile(0.75))
                IQR = Q3 - Q1
                
                if IQR == 0:
                    outliers_iqr = 0
                    outliers_zscore = 0
                    lower_bound = Q1
                    upper_bound = Q3
                else:
                    lower_bound = Q1 - 1.5 * IQR
                    upper_bound = Q3 + 1.5 * IQR
                    outliers_iqr = int(((self.data[col] < lower_bound) | (self.data[col] > upper_bound)).sum())
                    
                    try:
                        z_scores = np.abs(scipy_stats.zscore(self.data[col].dropna()))
                        outliers_zscore = int((z_scores > 3).sum())
                    except:
                        outliers_zscore = 0
                
                outliers_info[col] = {
                    'iqr_count': int(outliers_iqr),
                    'iqr_percentage': float(round(outliers_iqr / len(self.data) * 100, 2)) if len(self.data) > 0 else 0,
                    'zscore_count': int(outliers_zscore),
                    'lower_bound': float(lower_bound),
                    'upper_bound': float(upper_bound)
                }
            except Exception as e:
                outliers_info[col] = {
                    'iqr_count': 0,
                    'iqr_percentage': 0,
                    'zscore_count': 0,
                    'lower_bound': 0,
                    'upper_bound': 0
                }
        
        self.analysis_results['outliers'] = outliers_info
        
        datetime_cols = self.metadata.get('datetime_columns', [])
        if datetime_cols:
            temporal_info = {}
            for col in datetime_cols[:3]:
                try:
                    dates = pd.to_datetime(self.data[col])
                    temporal_info[col] = {
                        'min_date': str(dates.min()),
                        'max_date': str(dates.max()),
                        'date_range_days': int((dates.max() - dates.min()).days),
                        'unique_dates': int(dates.nunique())
                    }
                except:
                    pass
            if temporal_info:
                self.analysis_results['temporal_analysis'] = temporal_info
    
    def detect_dataset_type(self):
        """Detectar tipo de dataset"""
        column_names = [c.lower() for c in self.data.columns]
        all_columns = ' '.join(column_names)
        
        patterns = {
            'sales': ['venta', 'sold', 'price', 'amount', 'revenue', 'total', 'product', 'customer', 'qty'],
            'employees': ['employee', 'empleado', 'salary', 'department', 'hire', 'position', 'puesto'],
            'customers': ['customer', 'cliente', 'email', 'phone', 'address', 'city', 'country'],
            'products': ['product', 'producto', 'category', 'stock', 'sku', 'brand'],
            'inventory': ['stock', 'warehouse', 'location', 'quantity', 'sku'],
            'financial': ['income', 'ingresos', 'expense', 'gasto', 'balance', 'profit'],
            'marketing': ['campaign', 'clicks', 'conversions', 'impression', 'ctr'],
            'health': ['patient', 'diagnosis', 'treatment', 'medical', 'health'],
            'education': ['student', 'course', 'grade', 'score', 'enrollment']
        }
        
        scores = {}
        for dtype, keywords in patterns.items():
            scores[dtype] = sum(1 for k in keywords if k in all_columns)
        
        detected = max(scores, key=scores.get)
        self.analysis_results['dataset_type'] = detected
        self.analysis_results['dataset_type_score'] = float(scores[detected] / len(patterns[detected]))
    
    def generate_charts(self):
        """Generar datos para múltiples tipos de gráficos"""
        numeric_cols = self.metadata.get('numeric_columns', [])
        string_cols = self.metadata.get('string_columns', [])
        
        charts = {}
        
        for i, col in enumerate(numeric_cols[:3]):
            hist, edges = np.histogram(self.data[col].dropna(), bins=min(20, len(self.data) // 5))
            charts[f'distribution_{i}'] = {
                'type': 'histogram',
                'column': col,
                'labels': [f"{float(edges[j]):.2f}-{float(edges[j+1]):.2f}" for j in range(len(edges)-1)],
                'data': hist.tolist()
            }
        
        if numeric_cols:
            charts['boxplot'] = {
                'type': 'boxplot',
                'data': {col: {
                    'min': float(self.data[col].min()),
                    'q1': float(self.data[col].quantile(0.25)),
                    'median': float(self.data[col].median()),
                    'q3': float(self.data[col].quantile(0.75)),
                    'max': float(self.data[col].max())
                } for col in numeric_cols[:5]}
            }
        
        if len(numeric_cols) >= 2:
            charts['scatter'] = {
                'type': 'scatter',
                'columns': [numeric_cols[0], numeric_cols[1]],
                'data': list(zip(
                    self.data[numeric_cols[0]].dropna().head(100).tolist(),
                    self.data[numeric_cols[1]].dropna().head(100).tolist()
                ))
            }
        
        if string_cols:
            col = string_cols[0]
            value_counts = self.data[col].value_counts().head(8)
            charts['pie'] = {
                'type': 'pie',
                'column': col,
                'labels': value_counts.index.tolist(),
                'data': value_counts.values.tolist()
            }
        
        type_counts = {
            'Numericos': len(numeric_cols),
            'Texto': len(string_cols),
            'Fechas': len(self.metadata.get('datetime_columns', [])),
            'Booleanos': len(self.metadata.get('boolean_columns', []))
        }
        charts['types'] = {
            'type': 'doughnut',
            'labels': [k for k, v in type_counts.items() if v > 0],
            'data': [v for v in type_counts.values() if v > 0]
        }
        
        datetime_cols = self.metadata.get('datetime_columns', [])
        if datetime_cols and numeric_cols:
            try:
                date_col = datetime_cols[0]
                numeric_col = numeric_cols[0]
                df_sorted = self.data[[date_col, numeric_col]].dropna().sort_values(date_col)
                charts['timeseries'] = {
                    'type': 'line',
                    'labels': df_sorted[date_col].astype(str).tolist()[:50],
                    'data': df_sorted[numeric_col].tolist()[:50]
                }
            except:
                pass
        
        self.analysis_results['charts'] = charts
    
    def generate_insights(self):
        """Generar insights automáticos"""
        insights = []
        rows = self.data.shape[0]
        
        quality_score = self.analysis_results['quality']['data_quality_score']
        if quality_score == 1.0:
            insights.append("✓ Excelente: Dataset con calidad perfecta")
        elif quality_score > 0.9:
            insights.append(f"✓ Muy Buena: Calidad de {quality_score*100:.1f}%")
        elif quality_score > 0.7:
            insights.append(f"⚠️ Aceptable: Calidad de {quality_score*100:.1f}% - revisar duplicados")
        else:
            insights.append(f"🔴 Critica: Calidad de {quality_score*100:.1f}% - necesita limpieza")
        
        dups = self.analysis_results['quality']['duplicates']
        if dups > 0:
            insights.append(f"⚠️ Encontradas {dups} filas duplicadas ({dups/rows*100:.1f}%)")
        
        missing = self.analysis_results['quality']['total_missing']
        if missing > 0:
            insights.append(f"⚠️ {missing} valores faltantes en todo el dataset")
        
        dataset_type = self.analysis_results.get('dataset_type', 'generico')
        insights.append(f"📊 Dataset detectado como: {dataset_type}")
        
        numeric_cols = self.metadata.get('numeric_columns', [])
        for col in numeric_cols[:3]:
            stats = self.analysis_results['statistics'].get(col, {})
            cv = (stats.get('std', 0) / abs(stats.get('mean', 1))) * 100 if stats.get('mean') else 0
            if cv > 50:
                insights.append(f"📈 '{col}' tiene alta variabilidad (CV: {cv:.1f}%)")
            
            skew = stats.get('skewness', 0)
            if abs(skew) > 1:
                insights.append(f"⚠️ '{col}' tiene asimetria significativa ({skew:.2f})")
        
        for col, outlier_info in self.analysis_results['outliers'].items():
            if outlier_info['iqr_count'] > 0:
                insights.append(f"🔍 '{col}' contiene {outlier_info['iqr_count']} outliers ({outlier_info['iqr_percentage']:.1f}%)")
        
        self.analysis_results['insights'] = insights
    
    def generate_recommendations(self):
        """Generar recomendaciones"""
        recs = []
        
        quality_score = self.analysis_results['quality']['data_quality_score']
        if quality_score < 0.95:
            recs.append("🔧 Considera limpiar datos duplicados")
        
        if self.analysis_results['quality']['total_missing'] > 0:
            recs.append("🔧 Implementar estrategia para valores faltantes")
        
        if self.analysis_results['quality']['empty_strings'] > 0:
            recs.append("🔧 Detectadas cadenas vacias - normalizar")
        
        numeric_cols = self.metadata.get('numeric_columns', [])
        if len(numeric_cols) > 0:
            for col in numeric_cols[:3]:
                if self.analysis_results['outliers'][col]['iqr_count'] > 0:
                    recs.append(f"🔧 Revisar outliers en '{col}'")
                    break
        
        if len(numeric_cols) < len(self.data.columns) * 0.3:
            recs.append("ℹ️ Dataset principalmente cualitativo")
        
        if self.data.shape[0] < 100:
            recs.append("⚠️ Dataset pequeño - resultados pueden variar")
        
        if len(self.metadata.get('datetime_columns', [])) > 0:
            recs.append("📊 Explorar analisis de series temporales")
        
        self.analysis_results['recommendations'] = recs
    
    def format_output(self):
        """Formatear salida JSON"""
        output = {
            'success': True,
            'metadata': self.metadata,
            'quality': self.analysis_results.get('quality', {}),
            'statistics': self.analysis_results.get('statistics', {}),
            'outliers': self.analysis_results.get('outliers', {}),
            'correlations': self.analysis_results.get('correlations', {}),
            'temporal_analysis': self.analysis_results.get('temporal_analysis', {}),
            'type_distribution': self.analysis_results.get('type_distribution', {}),
            'dataset_type': self.analysis_results.get('dataset_type', 'generic'),
            'dataset_type_score': self.analysis_results.get('dataset_type_score', 0),
            'charts': self.analysis_results.get('charts', {}),
            'insights': self.analysis_results.get('insights', []),
            'recommendations': self.analysis_results.get('recommendations', [])
        }
        return json.dumps(output, ensure_ascii=False, default=str)
    
    def error_output(self, error_msg):
        """Formatear error JSON"""
        return json.dumps({
            'success': False,
            'error': error_msg
        }, ensure_ascii=False)

def main():
    """Funcion principal"""
    if len(sys.argv) < 2:
        print(json.dumps({'error': 'No file path provided'}))
        sys.exit(1)
    
    file_path = sys.argv[1]
    
    try:
        analyzer = AdvancedDataAnalyzer(file_path)
        result = analyzer.analyze()
        print(result)
    except Exception as e:
        print(json.dumps({
            'error': str(e),
            'success': False
        }, ensure_ascii=False))

if __name__ == '__main__':
    main()
