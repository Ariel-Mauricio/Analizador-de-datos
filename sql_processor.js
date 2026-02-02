const fs = require('fs');
const mysql = require('mysql');

// Procesar archivos SQL
function processSqlFile(filePath, dbConfig) {
  return new Promise((resolve, reject) => {
    try {
      // Leer archivo SQL
      const sqlContent = fs.readFileSync(filePath, 'utf8');
      
      // Dividir por punto y coma (simple parser)
      const statements = sqlContent
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--') && !s.startsWith('/*'));

      // Crear conexión
      const connection = mysql.createConnection({
        host: dbConfig.host,
        user: dbConfig.user,
        password: dbConfig.password,
        database: dbConfig.database
      });

      let executedCount = 0;
      let errorCount = 0;
      const errors = [];

      // Ejecutar cada statement
      let index = 0;
      
      function executeNext() {
        if (index >= statements.length) {
          connection.end();
          
          if (errorCount === 0) {
            resolve({
              success: true,
              executed: executedCount,
              errors: []
            });
          } else {
            resolve({
              success: false,
              executed: executedCount,
              errors: errors,
              message: `${executedCount} ejecutados, ${errorCount} errores`
            });
          }
          return;
        }

        const stmt = statements[index];
        index++;

        connection.query(stmt, (err, results) => {
          if (err) {
            errorCount++;
            errors.push({
              statement: stmt.substring(0, 100),
              error: err.message
            });
          } else {
            executedCount++;
          }
          
          executeNext();
        });
      }

      connection.connect((err) => {
        if (err) {
          reject({ success: false, error: 'Error conectando a BD: ' + err.message });
        } else {
          executeNext();
        }
      });

    } catch (e) {
      reject({ success: false, error: e.message });
    }
  });
}

module.exports = { processSqlFile };
