const { DatabaseSync } = require("node:sqlite");
const path = require("path");

const databasePath = path.join(
    __dirname,
    "..",
    "database",
    "foodwaste.db"
);

const db = new DatabaseSync(databasePath);


/* =========================================
   USERS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS users (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        name TEXT NOT NULL,

        email TEXT NOT NULL UNIQUE,

        phone TEXT NOT NULL,

        password TEXT NOT NULL,

        role TEXT NOT NULL
            CHECK(role IN ('donor', 'ngo', 'volunteer', 'admin')),

        organization TEXT,

        address TEXT,

        verification_status TEXT DEFAULT 'pending',

        created_at TEXT DEFAULT CURRENT_TIMESTAMP

    )
`);
/* =========================================
   USER ACCOUNT STATUS
   ========================================= */

try {
    db.exec(`
        ALTER TABLE users
        ADD COLUMN account_status TEXT DEFAULT 'active'
    `);
} catch (error) {
    // Column already exists
}

/* =========================================
   DONATIONS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS donations (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        donor_id INTEGER NOT NULL,

        food_name TEXT NOT NULL,

        quantity INTEGER NOT NULL,

        food_type TEXT NOT NULL,

        prepared_time TEXT NOT NULL,

        available_until TEXT NOT NULL,

        location TEXT NOT NULL,

        photo_url TEXT,

        notes TEXT,

        status TEXT DEFAULT 'available',

        moderation_status TEXT DEFAULT 'normal',

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (donor_id)
            REFERENCES users(id)

    )
`);

/* =========================================
   DONATION MODERATION STATUS
   ========================================= */

try {
    db.exec(`
        ALTER TABLE donations
        ADD COLUMN moderation_status TEXT DEFAULT 'normal'
    `);
} catch (error) {
    // Column already exists
}

/* =========================================
   NGO TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS ngos (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        user_id INTEGER NOT NULL,

        name TEXT NOT NULL,

        contact TEXT,

        address TEXT,

        service_area TEXT,

        verification_status TEXT DEFAULT 'pending',

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)

    )
`);


/* =========================================
   VOLUNTEERS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS volunteers (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        user_id INTEGER NOT NULL,

        availability TEXT,

        service_area TEXT,

        verification_status TEXT DEFAULT 'pending',

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (user_id)
            REFERENCES users(id)

    )
`);


/* =========================================
   PICKUP REQUESTS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS pickup_requests (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        donation_id INTEGER NOT NULL,

        ngo_id INTEGER NOT NULL,

        volunteer_id INTEGER,

        status TEXT DEFAULT 'requested',

        requested_at TEXT DEFAULT CURRENT_TIMESTAMP,

        pickup_at TEXT,

        delivery_at TEXT,

        FOREIGN KEY (donation_id)
            REFERENCES donations(id),

        FOREIGN KEY (ngo_id)
            REFERENCES ngos(id),

        FOREIGN KEY (volunteer_id)
            REFERENCES volunteers(id)

    )
`);


/* =========================================
   DISTRIBUTION RECORDS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS distribution_records (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        donation_id INTEGER NOT NULL,

        ngo_id INTEGER NOT NULL,

        quantity_distributed INTEGER NOT NULL,

        beneficiary_count INTEGER NOT NULL,

        distributed_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (donation_id)
            REFERENCES donations(id),

        FOREIGN KEY (ngo_id)
            REFERENCES ngos(id)

    )
`);


/* =========================================
   FEEDBACK TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS feedback (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        from_user_id INTEGER NOT NULL,

        related_donation_id INTEGER,

        rating INTEGER,

        comment TEXT,

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (from_user_id)
            REFERENCES users(id),

        FOREIGN KEY (related_donation_id)
            REFERENCES donations(id)

    )
`);


/* =========================================
   REPORTS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS reports (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        reported_by INTEGER NOT NULL,

        target_id INTEGER,

        reason TEXT NOT NULL,

        description TEXT,

        status TEXT DEFAULT 'open',

        resolution TEXT,

        created_at TEXT DEFAULT CURRENT_TIMESTAMP,

        FOREIGN KEY (reported_by)
            REFERENCES users(id)

    )
`);
/* =========================================
   ADMIN NOTIFICATIONS TABLE
   ========================================= */

db.exec(`
    CREATE TABLE IF NOT EXISTS admin_notifications (

        id INTEGER PRIMARY KEY AUTOINCREMENT,

        title TEXT NOT NULL,

        message TEXT NOT NULL,

        is_read INTEGER DEFAULT 0,

        created_at TEXT DEFAULT CURRENT_TIMESTAMP

    )
`);

console.log("FoodShare database initialized successfully.");

module.exports = db;