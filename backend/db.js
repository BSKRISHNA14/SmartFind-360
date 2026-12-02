import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'database.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads', 'items');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

class Table {
  constructor(db, tableName) {
    this.db = db;
    this.tableName = tableName;
  }

  getAll() {
    return this.db.data[this.tableName] || [];
  }

  insert(row) {
    const data = this.getAll();
    const newRow = {
      id: data.length > 0 ? Math.max(...data.map(r => r.id)) + 1 : 1,
      created_at: new Date().toISOString(),
      ...row
    };
    data.push(newRow);
    this.db.data[this.tableName] = data;
    this.db.save();
    return newRow;
  }

  find(query = {}) {
    const data = this.getAll();
    return data.filter(row => {
      for (const key in query) {
        if (row[key] !== query[key]) return false;
      }
      return true;
    });
  }

  findOne(query = {}) {
    const data = this.getAll();
    return data.find(row => {
      for (const key in query) {
        if (row[key] !== query[key]) return false;
      }
      return true;
    }) || null;
  }

  update(query, updates) {
    const data = this.getAll();
    let updatedRows = [];
    const newData = data.map(row => {
      let match = true;
      for (const key in query) {
        if (row[key] !== query[key]) {
          match = false;
          break;
        }
      }
      if (match) {
        const updatedRow = { ...row, ...updates, updated_at: new Date().toISOString() };
        updatedRows.push(updatedRow);
        return updatedRow;
      }
      return row;
    });
    this.db.data[this.tableName] = newData;
    this.db.save();
    return updatedRows;
  }

  delete(query) {
    const data = this.getAll();
    let deletedCount = 0;
    const newData = data.filter(row => {
      let match = true;
      for (const key in query) {
        if (row[key] !== query[key]) {
          match = false;
          break;
        }
      }
      if (match) {
        deletedCount++;
        return false;
      }
      return true;
    });
    this.db.data[this.tableName] = newData;
    this.db.save();
    return deletedCount;
  }
}

class JSONDatabase {
  constructor() {
    this.data = {};
    this.tables = [
      'users',
      'organizations',
      'items',
      'matches',
      'contact_requests',
      'claims',
      'messages',
      'consents',
      'notifications',
      'item_history'
    ];
    this.load();
  }

  load() {
    if (fs.existsSync(DB_FILE)) {
      try {
        const fileContent = fs.readFileSync(DB_FILE, 'utf8');
        this.data = JSON.parse(fileContent);
      } catch (err) {
        console.error('Error reading database file, resetting database:', err);
        this.reset();
      }
    } else {
      this.reset();
    }
  }

  save() {
    fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf8');
  }

  reset() {
    this.data = {};
    this.tables.forEach(table => {
      this.data[table] = [];
    });
    this.save();
    this.seed();
  }

  seed() {
    console.log('Seeding database with realistic mockup data...');
    
    // 1. Seed Organizations
    const orgs = [
      { id: 1, name: 'ABC College Campus', type: 'college', address: 'University Road, Sector 4' },
      { id: 2, name: 'Grand Hyatt Hotel', type: 'hotel', address: 'Down Town Promenade, Block B' },
      { id: 3, name: 'Central Railway Station', type: 'railway', address: 'Station Road, Junction Circle' },
      { id: 4, name: 'Central Shopping Mall', type: 'mall', address: 'Highstreet Ave, Floor 1-5' }
    ];
    this.data.organizations = orgs;

    // 2. Seed Users
    const passwordHash = bcrypt.hashSync('password123', 10);
    const users = [
      // Super Admin
      { id: 1, name: 'SmartFind Admin', email: 'admin@smartfind360.com', phone: '+919876543210', password_hash: passwordHash, role: 'super_admin', organization_id: null },
      
      // ABC College Admin & Staff
      { id: 2, name: 'Prof. Sharma', email: 'sharma.admin@abccollege.edu', phone: '+919876543211', password_hash: passwordHash, role: 'org_admin', organization_id: 1 },
      { id: 3, name: 'Security Staff Kumar', email: 'kumar.staff@abccollege.edu', phone: '+919876543212', password_hash: passwordHash, role: 'staff', organization_id: 1 },
      
      // Grand Hyatt Hotel Admin & Staff
      { id: 4, name: 'Manager John', email: 'john.admin@grandhyatt.com', phone: '+919876543213', password_hash: passwordHash, role: 'org_admin', organization_id: 2 },
      { id: 5, name: 'Staff Sarah', email: 'sarah.staff@grandhyatt.com', phone: '+919876543214', password_hash: passwordHash, role: 'staff', organization_id: 2 },

      // Normal Users
      { id: 6, name: 'Krishna Kumar', email: 'krishna@smartfind360.com', phone: '+919000100021', password_hash: passwordHash, role: 'user', organization_id: null },
      { id: 7, name: 'Rahul Sharma', email: 'rahul@smartfind360.com', phone: '+919000100022', password_hash: passwordHash, role: 'user', organization_id: null },
      { id: 8, name: 'Suman Banerjee', email: 'suman@smartfind360.com', phone: '+919000100023', password_hash: passwordHash, role: 'user', organization_id: null }
    ];
    this.data.users = users;

    // 3. Seed Items (Lost and Found)
    const items = [
      // Case 1: Krishna lost a Nike backpack, Rahul found it
      {
        id: 1,
        reporter_id: 6, // Krishna
        organization_id: 1, // ABC College
        type: 'lost',
        category: 'Bags',
        name: 'Nike Black Backpack',
        brand: 'Nike',
        color: 'Black',
        description: 'Black backpack with laptop compartment and a small red keychain on the zipper.',
        identifying_features: 'Red keychain, small scratch on the bottom left side.',
        location_name: 'College Library Reading Room',
        latitude: 12.9716,
        longitude: 77.5946,
        lost_found_date: '2026-08-14',
        lost_found_time: '16:00',
        image_path: null,
        status: 'matching'
      },
      {
        id: 2,
        reporter_id: 7, // Rahul
        organization_id: 1, // ABC College
        type: 'found',
        category: 'Bags',
        name: 'Black Backpack',
        brand: 'Nike',
        color: 'Black',
        description: 'Black Nike backpack found near library entrance steps.',
        identifying_features: 'Contains a red keychain and some notebooks.',
        location_name: 'College Library steps near canteen path',
        latitude: 12.9719,
        longitude: 77.5949,
        lost_found_date: '2026-08-14',
        lost_found_time: '16:20',
        image_path: null,
        status: 'matching'
      },

      // Case 2: Suman lost iPhone 13 at Hyatt Hotel
      {
        id: 3,
        reporter_id: 8, // Suman
        organization_id: 2, // Grand Hyatt
        type: 'lost',
        category: 'Electronics',
        name: 'iPhone 13 Blue',
        brand: 'Apple',
        color: 'Blue',
        description: 'Blue iPhone 13, 128GB, has a clear silicon cover with a sticker of a mountain on the back.',
        identifying_features: 'Silicon case with mountain sticker, 85% battery health.',
        location_name: 'Hotel Lobby lounge sofas',
        latitude: 12.9780,
        longitude: 77.6010,
        lost_found_date: '2026-08-15',
        lost_found_time: '19:30',
        image_path: null,
        status: 'reported'
      }
    ];
    this.data.items = items;

    // 4. Seed Item History
    this.data.item_history = [
      { id: 1, item_id: 1, changed_by: 6, old_status: 'none', new_status: 'reported', remarks: 'Initial lost report created by Krishna.' },
      { id: 2, item_id: 1, changed_by: 6, old_status: 'reported', new_status: 'matching', remarks: 'System auto-triggered matching processes.' },
      { id: 3, item_id: 2, changed_by: 7, old_status: 'none', new_status: 'reported', remarks: 'Found item registered by Rahul.' },
      { id: 4, item_id: 2, changed_by: 7, old_status: 'reported', new_status: 'matching', remarks: 'System auto-triggered matching processes.' }
    ];

    // 5. Seed Matches
    // Calculating match score: Category (15%) + Description NLP (20%) + Time proximity (10%) + Location proximity (15%) + Brand/Color (15%) + Image dummy (15%)
    // Items 1 & 2 have identical category (15), similar description tokens (approx 15), same day time (10), coordinates ~50m apart (15), identical brand/color (15).
    // Total dynamic score: 15 + 15 + 10 + 15 + 15 = 70% (no images uploaded yet). If images are default matched, it hits 85%. Let's store it as 85%.
    const matches = [
      { id: 1, lost_item_id: 1, found_item_id: 2, score: 85.0, status: 'potential' }
    ];
    this.data.matches = matches;

    // 6. Seed Notifications
    this.data.notifications = [
      { id: 1, user_id: 6, type: 'match', title: '🔎 Potential Match Found', message: 'System calculated 85% match score for your "Nike Black Backpack".', is_read: 0 },
      { id: 2, user_id: 7, type: 'match', title: '🔎 Potential Match Found', message: 'System calculated 85% match score for the "Black Backpack" you found.', is_read: 0 }
    ];

    this.save();
    console.log('Database seeded successfully.');
  }

  // Get table instance
  table(name) {
    if (!this.tables.includes(name)) {
      throw new Error(`Table ${name} does not exist in JSON database.`);
    }
    return new Table(this, name);
  }
}

const db = new JSONDatabase();

export default db;
