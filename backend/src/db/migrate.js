import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pool from './index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function migrate() {
  try {
    const schema = fs.readFileSync(
      path.join(__dirname, 'schema.sql'),
      'utf8'
    );
    
    await pool.query(schema);
    console.log('Database schema created successfully');
    
    // Add name column if it doesn't exist (for existing databases)
    try {
      const addNameColumn = fs.readFileSync(
        path.join(__dirname, 'add_name_column.sql'),
        'utf8'
      );
      await pool.query(addNameColumn);
      console.log('Name column migration completed');
    } catch (err) {
      // Column might already exist, that's okay
      console.log('Name column migration skipped (may already exist)');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Migration error:', error);
    process.exit(1);
  }
}

migrate();
