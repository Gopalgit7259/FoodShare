const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const db = require("./database");


const PORT = 3000;
/* =========================================
   VERIFICATION ACCESS CHECK
   ========================================= */

function isUserVerified(userId, role) {

    const user = db.prepare(`
        SELECT verification_status
        FROM users
        WHERE id = ? AND role = ?
    `).get(
        Number(userId),
        role
    );

    if (!user) {
        return {
            verified: false,
            status: "not_found"
        };
    }

    const status =
        String(
            user.verification_status || "pending"
        ).toLowerCase();

    return {
        verified: status === "verified",
        status: status
    };
}
function parseBody(req) {
    return new Promise((resolve, reject) => {

        let body = "";

        req.on("data", chunk => {
            body += chunk.toString();
        });

        req.on("end", () => {

            if (!body) {
                resolve({});
                return;
            }

            try {
                resolve(JSON.parse(body));
            } catch (error) {
                reject(error);
            }

        });

        req.on("error", error => {
            reject(error);
        });

    });
}

/* =========================================
   PASSWORD HASHING
   ========================================= */

function hashPassword(password) {

    const salt = crypto.randomBytes(16).toString("hex");

    const hash = crypto
        .scryptSync(password, salt, 64)
        .toString("hex");

    return `${salt}:${hash}`;
}


function verifyPassword(password, storedPassword) {

    const parts = storedPassword.split(":");

    if (parts.length !== 2) {
        return false;
    }

    const salt = parts[0];

    const originalHash = parts[1];

    const hash = crypto
        .scryptSync(password, salt, 64)
        .toString("hex");

    return crypto.timingSafeEqual(
        Buffer.from(hash, "hex"),
        Buffer.from(originalHash, "hex")
    );
}


/* =========================================
   RESPONSE HELPER
   ========================================= */

function sendJSON(res, statusCode, data) {

    res.writeHead(statusCode, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
    });

    res.end(JSON.stringify(data));
}


/* =========================================
   REQUEST BODY
   ========================================= */

function getRequestBody(req) {

    return new Promise((resolve, reject) => {

        let body = "";

        req.on("data", chunk => {

            body += chunk;

        });

        req.on("end", () => {

            try {

                resolve(
                    body ? JSON.parse(body) : {}
                );

            } catch (error) {

                reject(error);

            }

        });

    });

}

/* =========================================
   CREATE ADMIN NOTIFICATION
   ========================================= */

function createAdminNotification(title, message) {

    try {

        db.prepare(`
            INSERT INTO admin_notifications
            (
                title,
                message
            )
            VALUES (?, ?)
        `).run(
            title,
            message
        );

    } catch (error) {

        console.error(
            "Create admin notification error:",
            error
        );

    }
}
/* =========================================
   SERVER
   ========================================= */

const server = http.createServer(async (req, res) => {


    /* OPTIONS */

    if (req.method === "OPTIONS") {

        res.writeHead(204, {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Allow-Methods":
                "GET, POST, PUT, DELETE, OPTIONS"
        });

        res.end();

        return;
    }


    /* =====================================
       REGISTER
       ===================================== */

    if (
        req.method === "POST" &&
        req.url === "/api/register"
    ) {

        try {

            const data = await getRequestBody(req);


            if (
                !data.name ||
                !data.email ||
                !data.phone ||
                !data.password ||
                !data.role ||
                !data.address
            ) 

            {

                return sendJSON(res, 400, {

                    success: false,

                    message:
                        "Please fill all required fields."

                });

            }


            if (
                !["donor", "ngo", "volunteer"].includes(
                    data.role
                )
            ) {

                return sendJSON(res, 400, {

                    success: false,

                    message:
                        "Invalid registration role."

                });

            }


            if (data.password.length < 6) {

                return sendJSON(res, 400, {

                    success: false,

                    message:
                        "Password must contain at least 6 characters."

                });

            }


            const existingUser = db
                .prepare(
                    "SELECT id FROM users WHERE email = ?"
                )
                .get(data.email);


            if (existingUser) {

                return sendJSON(res, 409, {

                    success: false,

                    message:
                        "An account with this email already exists."

                });

            }


            const hashedPassword =
                hashPassword(data.password);


            const result = db
                .prepare(`
                    INSERT INTO users
                    (
                        name,
                        email,
                        phone,
                        password,
                        role,
                        organization,
                        address
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `)
                .run(

                    data.name,

                    data.email,

                    data.phone,

                    hashedPassword,

                    data.role,

                    data.organization || null,

                    data.address

                );

              /* ADMIN NOTIFICATION */

let notificationTitle =
    "👤 New User Registration";

let notificationMessage =
    "A new user has registered on FoodShare.";


if (data.role === "ngo") {

    notificationTitle =
        "🏢 New NGO Verification Request";

    notificationMessage =
        "A new NGO has registered and is waiting for administrator verification.";

}


if (data.role === "volunteer") {

    notificationTitle =
        "🚶 New Volunteer Verification Request";

    notificationMessage =
        "A new volunteer has registered and is waiting for administrator verification.";

}


if (data.role === "donor") {

    notificationTitle =
        "👤 New Donor Registration";

    notificationMessage =
        "A new donor has registered on FoodShare.";

}


createAdminNotification(
    notificationTitle,
    notificationMessage
);

            /* NGO */

            if (data.role === "ngo") {

                db.prepare(`
                    INSERT INTO ngos
                    (
                        user_id,
                        name,
                        contact,
                        address
                    )
                    VALUES (?, ?, ?, ?)
                `).run(

                    result.lastInsertRowid,

                    data.organization ||
                    data.name,

                    data.phone,

                    data.address

                );

            }


            /* VOLUNTEER */

            if (data.role === "volunteer") {

                db.prepare(`
                    INSERT INTO volunteers
                    (
                        user_id,
                        availability,
                        service_area
                    )
                    VALUES (?, ?, ?)
                `).run(

                    result.lastInsertRowid,

                    "Available",

                    data.address

                );

            }


            return sendJSON(res, 201, {

                success: true,

                message:
                    "Account created successfully.",

                userId:
                    Number(result.lastInsertRowid)

            });


        } catch (error) {

            console.error(error);

            return sendJSON(res, 500, {

                success: false,

                message:
                    "Registration failed."

            });

        }

    }


    /* =====================================
       LOGIN
       ===================================== */

    if (
        req.method === "POST" &&
        req.url === "/api/login"
    ) {

        try {

            const data = await getRequestBody(req);


            if (
                !data.email ||
                !data.password ||
                !data.role
            ) {

                return sendJSON(res, 400, {

                    success: false,

                    message:
                        "Email, password and role are required."

                });

            }


            const user = db
                .prepare(`
                    SELECT *
                    FROM users
                    WHERE email = ?
                    AND role = ?
                `)
                .get(
                    data.email,
                    data.role
                );


            if (!user) {

                return sendJSON(res, 401, {

                    success: false,

                    message:
                        "Invalid email, password or role."

                });

            }


            const passwordCorrect =
                verifyPassword(
                    data.password,
                    user.password
                );


            if (!passwordCorrect) {

                return sendJSON(res, 401, {

                    success: false,

                    message:
                        "Invalid email, password or role."

                });

            }

            /* =========================================
               CHECK USER ACCOUNT STATUS
               ========================================= */

            const accountStatus =
                String(
                    user.account_status || "active"
                ).toLowerCase();


            if (accountStatus === "inactive") {

                return sendJSON(res, 403, {

                    success: false,

                    message:
                        "Your account has been deactivated by the administrator. Please contact the administrator."

                });

            }


            return sendJSON(res, 200, {

                success: true,

                message:
                    "Login successful.",

                user: {

                    id: user.id,

                    name: user.name,

                    email: user.email,

                    role: user.role,

                    organization:
                        user.organization

                }

            });


        } catch (error) {

            console.error(error);

            return sendJSON(res, 500, {

                success: false,

                message:
                    "Login failed."

            });

        }

    }


    /* =====================================
       DATABASE TEST
       ===================================== */

    if (
        req.method === "GET" &&
        req.url === "/api/status"
    ) {

        return sendJSON(res, 200, {

            success: true,

            message:
                "FoodShare backend is running.",

            database:
                "Connected"

        });

    }

/* =====================================
   CREATE DONATION
   ===================================== */

if (
    req.method === "POST" &&
    req.url === "/api/donations"
) {

    try {

        const data = await getRequestBody(req);

        if (
            !data.donorId ||
            !data.foodName ||
            !data.quantity ||
            !data.foodType ||
            !data.preparedTime ||
            !data.availableUntil ||
            !data.location
        ) {

            return sendJSON(res, 400, {
                success: false,
                message: "Please fill all required donation fields."
            });

        }

        const donor = db
            .prepare(`
                SELECT id
                FROM users
                WHERE id = ?
                AND role = 'donor'
            `)
            .get(data.donorId);

        if (!donor) {

            return sendJSON(res, 403, {
                success: false,
                message: "Invalid donor account."
            });

        }

        const result = db
            .prepare(`
                INSERT INTO donations
                (
                    donor_id,
                    food_name,
                    quantity,
                    food_type,
                    prepared_time,
                    available_until,
                    location,
                    notes,
                    status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'available')
            `)
            .run(
                data.donorId,
                data.foodName,
                Number(data.quantity),
                data.foodType,
                data.preparedTime,
                data.availableUntil,
                data.location,
                data.notes || null
            );

            createAdminNotification(
    "🍱 New Food Donation",
    "A new food donation has been submitted by a donor."
);

        return sendJSON(res, 201, {

            success: true,

            message: "Food donation created successfully.",

            donationId:
                Number(result.lastInsertRowid)

        });

    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message: "Unable to create donation."

        });

    }

}


/* =====================================
   GET DONOR DONATIONS
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/donations")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );

        const donorId =
            url.searchParams.get("donorId");


        if (!donorId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Donor ID is required."

            });

        }


        const donations =
            db.prepare(`
                SELECT
                    id,
                    food_name,
                    quantity,
                    food_type,
                    prepared_time,
                    available_until,
                    location,
                    notes,
                    status,
                    moderation_status,
                    created_at
                FROM donations
                WHERE donor_id = ?
                ORDER BY id DESC
            `)
            .all(donorId);


        return sendJSON(res, 200, {

            success: true,

            donations

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load donations."

        });

    }

}

/* =====================================
   GET AVAILABLE DONATIONS FOR NGO
   ===================================== */

if (
    req.method === "GET" &&
    req.url === "/api/ngo/donations"
) {

    try {

        const donations = db
            .prepare(`
                SELECT
                    d.id,
                    d.food_name,
                    d.quantity,
                    d.food_type,
                    d.prepared_time,
                    d.available_until,
                    d.location,
                    d.notes,
                    d.status,
                    d.created_at,
                    u.name AS donor_name
                FROM donations d
                JOIN users u
                    ON d.donor_id = u.id
                WHERE d.status = 'available'
AND (
    d.moderation_status IS NULL
    OR d.moderation_status = 'normal'
)
                ORDER BY d.id DESC
            `)
            .all();


        return sendJSON(res, 200, {

            success: true,

            donations

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load available donations."

        });

    }

}

/* =====================================
   NGO REQUEST DONATION
   ===================================== */

if (
    req.method === "POST" &&
    req.url === "/api/ngo/request"
) {

    try {

        const data = await getRequestBody(req);
/* CHECK NGO VERIFICATION */

const ngo = db.prepare(`
    SELECT id, user_id
    FROM ngos
    WHERE id = ?
`).get(Number(data.ngoId));

if (!ngo) {
    return sendJSON(res, 403, {
        success: false,
        message: "Invalid NGO account."
    });
}

/* Check verification using USERS table ID */
const verification = isUserVerified(
    ngo.user_id,
    "ngo"
);

if (!verification.verified) {

    return sendJSON(res, 403, {

        success: false,

        message:
            verification.status === "rejected"
                ? "Your NGO verification was rejected. Please contact the administrator."
                : "Your NGO account is awaiting administrator verification."

    });

}
        if (!data.donationId || !data.ngoId) {

            return sendJSON(res, 400, {
                success: false,
                message: "Donation ID and NGO ID are required."
            });

        }


        /* Check donation */

        const donation = db
            .prepare(`
                SELECT id, status
                FROM donations
                WHERE id = ?
            `)
            .get(data.donationId);


        if (!donation) {

            return sendJSON(res, 404, {
                success: false,
                message: "Donation not found."
            });

        }


        if (donation.status !== "available") {

            return sendJSON(res, 400, {
                success: false,
                message: "This donation is no longer available."
            });

        }


        /* Prevent duplicate request */

        const existingRequest = db
            .prepare(`
                SELECT id
                FROM pickup_requests
                WHERE donation_id = ?
                AND ngo_id = ?
                AND status IN ('requested', 'accepted')
            `)
            .get(
                data.donationId,
                data.ngoId
            );


        if (existingRequest) {

            return sendJSON(res, 409, {
                success: false,
                message: "You have already requested this donation."
            });

        }


        /* Create request */

        const result = db
            .prepare(`
                INSERT INTO pickup_requests
                (
                    donation_id,
                    ngo_id,
                    status
                )
                VALUES (?, ?, 'requested')
            `)
            .run(
                data.donationId,
                data.ngoId
            );
            /* ADMIN NOTIFICATION */

createAdminNotification(
    "📦 New Pickup Request",
    "An NGO has requested a food donation pickup."
);


        return sendJSON(res, 201, {

            success: true,

            message:
                "Donation request submitted successfully.",

            requestId:
                Number(result.lastInsertRowid)

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to submit donation request."

        });

    }

}

/* =====================================
   GET NGO PROFILE
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/ngo/profile")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );


        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const ngo =
            db.prepare(`
                SELECT
                    id,
                    user_id,
                    name,
                    contact,
                    address,
                    service_area,
                    verification_status
                FROM ngos
                WHERE user_id = ?
            `)
            .get(userId);


        if (!ngo) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "NGO profile not found."

            });

        }


        return sendJSON(res, 200, {

            success: true,

            ngo

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load NGO profile."

        });

    }

}

/* =====================================
   GET NGO REQUESTS
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/ngo/requests")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );


        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const ngo =
            db.prepare(`
                SELECT id
                FROM ngos
                WHERE user_id = ?
            `)
            .get(userId);


        if (!ngo) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "NGO profile not found."

            });

        }


        const requests =
            db.prepare(`
                SELECT

                    pr.id AS request_id,

                    pr.status AS request_status,

                    pr.requested_at,

                    pr.pickup_at,

                    pr.delivery_at,

                    d.id AS donation_id,

                    d.food_name,

                    d.quantity,

                    d.food_type,

                    d.location,

                    u.name AS donor_name

                FROM pickup_requests pr

                JOIN donations d
                    ON pr.donation_id = d.id

                JOIN users u
                    ON d.donor_id = u.id

                WHERE pr.ngo_id = ?

                ORDER BY pr.id DESC
            `)
            .all(ngo.id);


        return sendJSON(res, 200, {

            success: true,

            requests

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load NGO requests."

        });

    }

}

/* =====================================
   GET AVAILABLE PICKUP REQUESTS
   ===================================== */

if (
    req.method === "GET" &&
    req.url === "/api/volunteer/pickups"
) {

    try {

        const pickups = db
            .prepare(`
                SELECT

                    pr.id AS request_id,

                    pr.status AS request_status,

                    pr.requested_at,

                    d.food_name,

                    d.quantity,

                    d.food_type,

                    d.location,

                    d.available_until,

                    donor.name AS donor_name,

                    ngo.name AS ngo_name,

                    ngo.address AS ngo_address

                FROM pickup_requests pr

                JOIN donations d
                    ON pr.donation_id = d.id

                JOIN users donor
                    ON d.donor_id = donor.id

                JOIN ngos ngo
                    ON pr.ngo_id = ngo.id

                WHERE pr.status = 'requested'

                ORDER BY pr.id DESC
            `)
            .all();


        return sendJSON(res, 200, {

            success: true,

            pickups

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load pickup requests."

        });

    }

}

/* =====================================
   ACCEPT PICKUP
   ===================================== */

if (
    req.method === "POST" &&
    req.url === "/api/volunteer/accept"
) {

    try {

        const data = await getRequestBody(req);
 /* CHECK VOLUNTEER ACCOUNT */

const volunteer =
    db.prepare(`
        SELECT
            id,
            user_id
        FROM volunteers
        WHERE id = ?
    `)
    .get(Number(data.volunteerId));


if (!volunteer) {

    return sendJSON(res, 403, {

        success: false,

        message:
            "Invalid volunteer account."

    });

}


/* CHECK VOLUNTEER VERIFICATION */

const verification =
    isUserVerified(
        volunteer.user_id,
        "volunteer"
    );


if (!verification.verified) {

    return sendJSON(res, 403, {

        success: false,

        message:
            verification.status === "rejected"
                ? "Your Volunteer verification was rejected. Please contact the administrator."
                : "Your Volunteer account is awaiting administrator verification."

    });

}

        if (!data.requestId || !data.volunteerId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Request ID and volunteer ID are required."

            });

        }


        /* Find request */

        const request =
            db.prepare(`
                SELECT
                    id,
                    status,
                    volunteer_id
                FROM pickup_requests
                WHERE id = ?
            `)
            .get(data.requestId);


        if (!request) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Pickup request not found."

            });

        }


        if (request.status !== "requested") {

            return sendJSON(res, 409, {

                success: false,

                message:
                    "This pickup has already been assigned."

            });

        }


        /* Assign volunteer */

        db.prepare(`
            UPDATE pickup_requests
            SET
                volunteer_id = ?,
                status = 'accepted',
                pickup_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `)
        .run(
            data.volunteerId,
            data.requestId
        );


        return sendJSON(res, 200, {

            success: true,

            message:
                "Pickup accepted successfully."

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to accept pickup."

        });

    }

}


/* =====================================
   GET VOLUNTEER PROFILE
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/volunteer/profile")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );


        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const volunteer =
            db.prepare(`
                SELECT
                    id,
                    user_id,
                    availability,
                    service_area,
                    verification_status
                FROM volunteers
                WHERE user_id = ?
            `)
            .get(userId);


        if (!volunteer) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Volunteer profile not found."

            });

        }


        return sendJSON(res, 200, {

            success: true,

            volunteer

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load volunteer profile."

        });

    }

}

/* =====================================
   GET MY VOLUNTEER PICKUPS
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/volunteer/my-pickups")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );

        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const volunteer =
            db.prepare(`
                SELECT id
                FROM volunteers
                WHERE user_id = ?
            `)
            .get(userId);


        if (!volunteer) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Volunteer profile not found."

            });

        }


        const pickups =
            db.prepare(`
                SELECT

                    pr.id AS request_id,

                    pr.status AS request_status,

                    pr.requested_at,

                    pr.pickup_at,

                    pr.delivery_at,

                    d.food_name,

                    d.quantity,

                    d.food_type,

                    d.location,

                    donor.name AS donor_name,

                    ngo.name AS ngo_name,

                    ngo.address AS ngo_address

                FROM pickup_requests pr

                JOIN donations d
                    ON pr.donation_id = d.id

                JOIN users donor
                    ON d.donor_id = donor.id

                JOIN ngos ngo
                    ON pr.ngo_id = ngo.id

                WHERE pr.volunteer_id = ?

                ORDER BY pr.id DESC
            `)
            .all(volunteer.id);


        return sendJSON(res, 200, {

            success: true,

            pickups

        });


    } catch (error) {

        console.error(error);

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load your pickups."

        });

    }

}
// ===============================
// VOLUNTEER - UPDATE PICKUP STATUS
// ===============================

if (req.method === "POST" && req.url === "/api/volunteer/update-status") {
  try {
    const body = await parseBody(req);


    const requestId = Number(body.requestId);
    const volunteerId = Number(body.volunteerId);
    const newStatus = String(body.status || "").toLowerCase();

    const allowedStatuses = [
      "picked_up",
      "delivered"
    ];

    if (!requestId || !volunteerId || !allowedStatuses.includes(newStatus)) {
      return sendJSON(res, 400, {
        success: false,
        message: "Invalid request data."
      });
    }

    const request = db.prepare(`
      SELECT *
      FROM pickup_requests
      WHERE id = ? AND volunteer_id = ?
    `).get(requestId, volunteerId);

    if (!request) {
      return sendJSON(res, 404, {
        success: false,
        message: "Pickup request not found."
      });
    }

    if (newStatus === "picked_up" && request.status !== "accepted") {
      return sendJSON(res, 400, {
        success: false,
        message: "Pickup can only be marked after acceptance."
      });
    }

    if (newStatus === "delivered" && request.status !== "picked_up") {
      return sendJSON(res, 400, {
        success: false,
        message: "Delivery can only be marked after pickup."
      });
    }

    if (newStatus === "picked_up") {
      db.prepare(`
        UPDATE pickup_requests
        SET status = ?,
            pickup_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run("picked_up", requestId);

      db.prepare(`
        UPDATE donations
        SET status = ?
        WHERE id = ?
      `).run("picked_up", request.donation_id);
    }
    /* ADMIN NOTIFICATION */

createAdminNotification(
    "🚚 Pickup Completed",
    `Pickup request #${requestId} has been picked up by the volunteer.`
);

    if (newStatus === "delivered") {
      db.prepare(`
        UPDATE pickup_requests
        SET status = ?,
            delivery_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run("delivered", requestId);

      db.prepare(`
        UPDATE donations
        SET status = ?
        WHERE id = ?
      `).run("delivered", request.donation_id);
    }
    /* ADMIN NOTIFICATION */

createAdminNotification(
    "📦 Donation Delivered",
    `Pickup request #${requestId} has been delivered to the NGO.`
);

    return sendJSON(res, 200, {
      success: true,
      message: `Pickup status updated to ${newStatus}.`
    });

  } catch (error) {
    console.error("Update pickup status error:", error);

    return sendJSON(res, 500, {
      success: false,
      message: "Server error while updating pickup status."
    });
  }
}
/* =========================================
   NGO DISTRIBUTION
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/ngo/distribute"
) {

    try {

        const body = await parseBody(req);

        const requestId =
            Number(body.requestId);

        const ngoId =
            Number(body.ngoId);

        const quantityDistributed =
            Number(body.quantityDistributed);

        const beneficiaryCount =
            Number(body.beneficiaryCount);

        const distributedAt =
            body.distributedAt ||
            new Date().toISOString();


        /* BASIC VALIDATION */

        if (
            !requestId ||
            !ngoId ||
            !quantityDistributed ||
            !beneficiaryCount
        ) {

            sendJSON(res, 400, {
                success: false,
                message:
                    "Please provide all distribution details."
            });

            return;
        }


        if (
            quantityDistributed <= 0 ||
            beneficiaryCount <= 0
        ) {

            sendJSON(res, 400, {
                success: false,
                message:
                    "Quantity and beneficiary count must be greater than zero."
            });

            return;
        }


        /* FIND REQUEST */

        const request =
            db.prepare(`
                SELECT
                    pr.id AS request_id,
                    pr.status AS request_status,
                    pr.ngo_id,
                    pr.donation_id,

                    d.food_name,
                    d.quantity AS donation_quantity,
                    d.status AS donation_status,

                    n.name AS ngo_name

                FROM pickup_requests pr

                JOIN donations d
                    ON d.id = pr.donation_id

                JOIN ngos n
                    ON n.id = pr.ngo_id

                WHERE pr.id = ?
            `).get(requestId);


        if (!request) {

            sendJSON(res, 404, {
                success: false,
                message:
                    "Pickup request not found."
            });

            return;
        }


        /* CHECK NGO */

        if (
            Number(request.ngo_id) !== ngoId
        ) {

            sendJSON(res, 403, {
                success: false,
                message:
                    "This donation does not belong to your NGO."
            });

            return;
        }


        /* ONLY DELIVERED DONATIONS */

        if (
            request.request_status !== "delivered"
        ) {

            sendJSON(res, 400, {
                success: false,
                message:
                    "Only delivered donations can be distributed."
            });

            return;
        }


        /* CHECK QUANTITY */

        if (
            quantityDistributed >
            Number(request.donation_quantity)
        ) {

            sendJSON(res, 400, {
                success: false,
                message:
                    "Distributed quantity cannot exceed donated quantity."
            });

            return;
        }


        /* PREVENT DUPLICATE DISTRIBUTION */

        const existingDistribution =
            db.prepare(`
                SELECT id
                FROM distribution_records
                WHERE donation_id = ?
                LIMIT 1
            `).get(request.donation_id);


        if (existingDistribution) {

            sendJSON(res, 400, {
                success: false,
                message:
                    "This donation has already been distributed."
            });

            return;
        }


        /* CREATE DISTRIBUTION RECORD */

        const distribution =
            db.prepare(`
                INSERT INTO distribution_records
                (
                    donation_id,
                    ngo_id,
                    quantity_distributed,
                    beneficiary_count,
                    distributed_at
                )
                VALUES (?, ?, ?, ?, ?)
            `).run(
                request.donation_id,
                ngoId,
                quantityDistributed,
                beneficiaryCount,
                distributedAt
            );


        /* UPDATE PICKUP REQUEST */

        db.prepare(`
            UPDATE pickup_requests
            SET status = ?
            WHERE id = ?
        `).run(
            "distributed",
            requestId
        );


        /* UPDATE DONATION */

        db.prepare(`
            UPDATE donations
            SET status = ?
            WHERE id = ?
        `).run(
            "completed",
            request.donation_id
        );
        /* ADMIN NOTIFICATION */

createAdminNotification(
    "🎯 Donation Distributed",
    `Donation #${request.donation_id} has been distributed to beneficiaries by ${request.ngo_name}.`
);


        sendJSON(res, 200, {

            success: true,

            message:
                "Donation distributed successfully.",

            distributionId:
                Number(distribution.lastInsertRowid),

            donationId:
                request.donation_id,

            status:
                "completed"

        });


    } catch (error) {

        console.error(
            "NGO distribution error:",
            error
        );

        sendJSON(res, 500, {

            success: false,

            message:
                "Server error while recording distribution."

        });

    }

    return;
}

/* =====================================
   GET NGO DELIVERED DONATIONS
   ===================================== */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/ngo/delivered")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );

        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        /* Find NGO database ID */

        const ngo =
            db.prepare(`
                SELECT id
                FROM ngos
                WHERE user_id = ?
            `)
            .get(userId);


        if (!ngo) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "NGO profile not found."

            });

        }


        /* Find delivered donations */

        const donations =
            db.prepare(`
                SELECT

                    pr.id AS request_id,

                    d.id AS donation_id,

                    d.food_name,

                    d.quantity,

                    d.food_type,

                    d.location,

                    d.notes,

                    d.status AS donation_status,

                    pr.status AS request_status,

                    pr.pickup_at,

                    pr.delivery_at,

                    donor.name AS donor_name

                FROM pickup_requests pr

                JOIN donations d
                    ON pr.donation_id = d.id

                JOIN users donor
                    ON d.donor_id = donor.id

                WHERE pr.ngo_id = ?

                AND pr.status = 'delivered'

                ORDER BY pr.id DESC
            `)
            .all(ngo.id);


        return sendJSON(res, 200, {

            success: true,

            donations

        });


    } catch (error) {

        console.error(
            "Load delivered donations error:",
            error
        );


        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load delivered donations."

        });

    }

}
/* =========================================
   ADMIN ANALYTICS
   ========================================= */

if (req.method === "GET" && req.url === "/api/admin/analytics") {
    try {
        const totalDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
        `).get().count;

        const completedDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'completed'
        `).get().count;

        const availableDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'available'
        `).get().count;

        const requestedDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'requested'
        `).get().count;

        const pickedUpDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'picked_up'
        `).get().count;

        const deliveredDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'delivered'
        `).get().count;

        const distributedDonations = db.prepare(`
            SELECT COUNT(*) AS count
            FROM donations
            WHERE status = 'distributed'
        `).get().count;

        const totalQuantity = db.prepare(`
            SELECT COALESCE(SUM(quantity), 0) AS total
            FROM donations
        `).get().total;

        const totalDistributedQuantity = db.prepare(`
            SELECT COALESCE(SUM(quantity_distributed), 0) AS total
            FROM distribution_records
        `).get().total;

        const totalBeneficiaries = db.prepare(`
            SELECT COALESCE(SUM(beneficiary_count), 0) AS total
            FROM distribution_records
        `).get().total;

        const totalUsers = db.prepare(`
            SELECT COUNT(*) AS count
            FROM users
        `).get().count;

        const totalNGOs = db.prepare(`
            SELECT COUNT(*) AS count
            FROM users
            WHERE role = 'ngo'
        `).get().count;

        const totalVolunteers = db.prepare(`
            SELECT COUNT(*) AS count
            FROM users
            WHERE role = 'volunteer'
        `).get().count;

        const totalDonors = db.prepare(`
            SELECT COUNT(*) AS count
            FROM users
            WHERE role = 'donor'
        `).get().count;

        const foodTypes = db.prepare(`
            SELECT
                food_type,
                COUNT(*) AS count
            FROM donations
            GROUP BY food_type
            ORDER BY count DESC
        `).all();

        return sendJSON(res, 200, {
            success: true,
            analytics: {
                totalDonations,
                completedDonations,
                availableDonations,
                requestedDonations,
                pickedUpDonations,
                deliveredDonations,
                distributedDonations,
                totalQuantity,
                totalDistributedQuantity,
                totalBeneficiaries,
                totalUsers,
                totalNGOs,
                totalVolunteers,
                totalDonors,
                foodTypes
            }
        });

    } catch (error) {
        console.error("Admin analytics error:", error);

        return sendJSON(res, 500, {
            success: false,
            message: "Failed to load analytics."
        });
    }
}

/* =========================================
   IMPACT STATISTICS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/impact"
) {

    try {

        /* TOTAL DONATIONS + TOTAL MEALS */

        const donationStats =
            db.prepare(`
                SELECT
                    COUNT(*) AS totalDonations,
                    COALESCE(SUM(quantity), 0) AS totalMeals
                FROM donations
            `).get();


        /* COMPLETED / DISTRIBUTED DONATIONS */

        const completedStats =
            db.prepare(`
                SELECT COUNT(*) AS completedPickups
                FROM donations
                WHERE LOWER(status) IN (
                    'completed',
                    'distributed'
                )
            `).get();


        /* TOTAL BENEFICIARIES */

        const beneficiaryStats =
            db.prepare(`
                SELECT
                    COALESCE(
                        SUM(beneficiary_count),
                        0
                    ) AS beneficiariesReached
                FROM distribution_records
            `).get();


        /* SEND RESPONSE AND STOP */

        return sendJSON(res, 200, {

            success: true,

            totalDonations:
                Number(donationStats.totalDonations),

            totalMeals:
                Number(donationStats.totalMeals),

            completedPickups:
                Number(completedStats.completedPickups),

            beneficiariesReached:
                Number(
                    beneficiaryStats.beneficiariesReached
                )

        });


    } catch (error) {

        console.error(
            "Impact statistics error:",
            error
        );


        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load impact statistics."

        });

    }

}
/* =========================================
   ADMIN DASHBOARD API
   ========================================= */


/* =========================================
   ADMIN STATISTICS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/stats"
) {

    try {

        const totalUsers =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM users
            `).get().count;


        const totalDonations =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM donations
            `).get().count;


        const totalMeals =
            db.prepare(`
                SELECT COALESCE(SUM(quantity), 0) AS total
                FROM donations
            `).get().total;


        const totalPickups =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM pickup_requests
            `).get().count;


        const completedDonations =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM donations
                WHERE status = 'completed'
            `).get().count;


        const totalNGOs =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM users
                WHERE role = 'ngo'
            `).get().count;


        const totalVolunteers =
            db.prepare(`
                SELECT COUNT(*) AS count
                FROM users
                WHERE role = 'volunteer'
            `).get().count;


        const totalBeneficiaries =
            db.prepare(`
                SELECT COALESCE(
                    SUM(beneficiary_count), 0
                ) AS total
                FROM distribution_records
            `).get().total;


        return sendJSON(res, 200, {

            success: true,

            stats: {

                totalUsers,
                totalDonations,
                totalMeals,
                totalPickups,
                completedDonations,
                totalNGOs,
                totalVolunteers,
                totalBeneficiaries

            }

        });


    } catch (error) {

        console.error(
            "Admin statistics error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load admin statistics."

        });

    }

}

/* =========================================
   ADMIN NOTIFICATIONS
   ========================================= */

/* GET ADMIN NOTIFICATIONS */

if (
    req.method === "GET" &&
    req.url === "/api/admin/notifications"
) {

    try {

        const notifications =
            db.prepare(`
                SELECT
                    id,
                    title,
                    message,
                    is_read,
                    created_at
                FROM admin_notifications
                WHERE is_read = 0
                ORDER BY id DESC
                LIMIT 20
            `).all();


        return sendJSON(res, 200, {

            success: true,

            notifications

        });

    } catch (error) {

        console.error(
            "Admin notifications error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load notifications."

        });

    }

}


/* MARK ALL ADMIN NOTIFICATIONS AS READ */

if (
    req.method === "POST" &&
    req.url === "/api/admin/notifications/read"
) {

    try {

        db.prepare(`
            UPDATE admin_notifications
            SET is_read = 1
            WHERE is_read = 0
        `).run();


        return sendJSON(res, 200, {

            success: true,

            message:
                "Notifications marked as read."

        });

    } catch (error) {

        console.error(
            "Mark notifications read error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to mark notifications as read."

        });

    }

}
/* =========================================
   ADMIN USERS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/users"
) {

    try {

        const users =
            db.prepare(`
                SELECT
                    id,
                    name,
                    email,
                    phone,
                    role,
                    organization,
                    address,
                    verification_status,
                    account_status,
                    created_at
                FROM users
                ORDER BY id DESC
            `).all();


        return sendJSON(res, 200, {

            success: true,

            users

        });


    } catch (error) {

        console.error(
            "Admin users error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load users."

        });

    }

}
/* =========================================
   ADMIN ACCOUNT STATUS MANAGEMENT
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/admin/account-status"
) {
    try {
        const data = await getRequestBody(req);

        const userId = Number(data.userId);
        const accountStatus = String(
            data.accountStatus || ""
        ).toLowerCase();

        if (!userId || !["active", "inactive"].includes(accountStatus)) {
            return sendJSON(res, 400, {
                success: false,
                message: "Invalid user ID or account status."
            });
        }

        const user = db.prepare(`
            SELECT id, role
            FROM users
            WHERE id = ?
        `).get(userId);

        if (!user) {
            return sendJSON(res, 404, {
                success: false,
                message: "User not found."
            });
        }

        // Admin account cannot be deactivated
        if (user.role === "admin") {
            return sendJSON(res, 403, {
                success: false,
                message: "Admin account cannot be deactivated."
            });
        }

        db.prepare(`
            UPDATE users
            SET account_status = ?
            WHERE id = ?
        `).run(accountStatus, userId);

        return sendJSON(res, 200, {
            success: true,
            message:
                accountStatus === "active"
                    ? "User account activated successfully."
                    : "User account deactivated successfully."
        });

    } catch (error) {
        console.error(
            "Admin account status error:",
            error
        );

        return sendJSON(res, 500, {
            success: false,
            message: "Failed to update account status."
        });
    }
}

/* =========================================
   ADMIN DONATIONS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/donations"
) {

    try {

        const donations =
            db.prepare(`
                SELECT

                    d.id,
                    d.food_name,
                    d.quantity,
                    d.food_type,
                    d.location,
                    d.status,
                    d.moderation_status,
                    d.created_at,
                    d.notes,

                    u.name AS donor_name

                FROM donations d

                LEFT JOIN users u
                    ON d.donor_id = u.id

                ORDER BY d.id DESC

                LIMIT 20
            `).all();


        return sendJSON(res, 200, {

            success: true,

            donations

        });


    } catch (error) {

        console.error(
            "Admin donations error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load donations."

        });

    }

}

/* =========================================
   ADMIN DONATION MODERATION
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/admin/donation-moderation"
) {

    try {

        const data =
            await getRequestBody(req);


        /* =====================================
           GET DONATION ID
           ===================================== */

        const donationId =
            Number(data.donationId);


        /* =====================================
           GET MODERATION STATUS
           Accept both:
           status
           moderationStatus
           ===================================== */

        const moderationStatus =
            String(
                data.moderationStatus ||
                data.status ||
                ""
            )
            .trim()
            .toLowerCase();


        /* =====================================
           VALIDATION
           ===================================== */

        if (
            !donationId ||
            !moderationStatus
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Donation ID and moderation status are required."

            });

        }


        /* =====================================
           ALLOWED STATUSES
           ===================================== */

        const allowedStatuses = [
            "normal",
            "flagged",
            "removed"
        ];


        if (
            !allowedStatuses.includes(
                moderationStatus
            )
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Invalid moderation status."

            });

        }


        /* =====================================
           CHECK DONATION
           ===================================== */

        const donation =
            db.prepare(`
                SELECT
                    id,
                    food_name,
                    moderation_status
                FROM donations
                WHERE id = ?
            `)
            .get(
                donationId
            );


        if (!donation) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Donation not found."

            });

        }


        /* =====================================
           UPDATE MODERATION STATUS
           ===================================== */

        db.prepare(`
            UPDATE donations
            SET moderation_status = ?
            WHERE id = ?
        `)
        .run(
            moderationStatus,
            donationId
        );


        /* =====================================
           SUCCESS RESPONSE
           ===================================== */

        return sendJSON(res, 200, {

            success: true,

            message:
                `Donation marked as ${moderationStatus}.`,

            donationId:
                donationId,

            status:
                moderationStatus

        });


    } catch (error) {

        console.error(
            "Donation moderation error:",
            error
        );


        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to update donation moderation status."

        });

    }

}
/*=====
   ADMIN PICKUP REQUESTS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/pickups"
) {

    try {

        const pickups =
            db.prepare(`
                SELECT

                    pr.id AS request_id,
                    pr.status AS request_status,
                    pr.requested_at,
                    pr.pickup_at,
                    pr.delivery_at,

                    d.food_name,
                    d.quantity,
                    d.food_type,
                    d.location,

                    donor.name AS donor_name,
                    ngo_user.name AS ngo_name,
                    volunteer_user.name AS volunteer_name

                FROM pickup_requests pr

                LEFT JOIN donations d
                    ON pr.donation_id = d.id

                LEFT JOIN ngos ngo
                    ON pr.ngo_id = ngo.id

                LEFT JOIN users ngo_user
                    ON ngo.user_id = ngo_user.id

                LEFT JOIN volunteers volunteer
                    ON pr.volunteer_id = volunteer.id

                LEFT JOIN users volunteer_user
                    ON volunteer.user_id = volunteer.id

                LEFT JOIN users donor
                    ON d.donor_id = donor.id

                ORDER BY pr.id DESC

                LIMIT 20
            `).all();


        return sendJSON(res, 200, {

            success: true,

            pickups

        });


    } catch (error) {

        console.error(
            "Admin pickups error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load pickup requests."

        });

    }

}
/* =========================================
   ADMIN PICKUP STATUS UPDATE
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/admin/pickup-status"
) {

    try {

        const data =
            await getRequestBody(req);

        const requestId =
            Number(data.requestId);

        const status =
            String(
                data.status || ""
            ).toLowerCase();


        /* VALIDATION */

        if (!requestId || !status) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Pickup request ID and status are required."

            });

        }


        const allowedStatuses = [
            "approved",
            "cancelled"
        ];


        if (
            !allowedStatuses.includes(status)
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Invalid pickup status."

            });

        }


        /* CHECK PICKUP REQUEST */

        const pickup =
            db.prepare(`
                SELECT id
                FROM pickup_requests
                WHERE id = ?
            `).get(requestId);


        if (!pickup) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Pickup request not found."

            });

        }


        /* UPDATE STATUS */

        db.prepare(`
            UPDATE pickup_requests
            SET status = ?
            WHERE id = ?
        `).run(
            status,
            requestId
        );
        /* ADMIN NOTIFICATION */

let pickupNotificationTitle =
    "📦 Pickup Status Updated";

let pickupNotificationMessage =
    `Pickup request #${requestId} status changed to ${status}.`;


if (status === "approved") {

    pickupNotificationTitle =
        "✅ Pickup Request Approved";

    pickupNotificationMessage =
        `Pickup request #${requestId} has been approved by the administrator.`;

}


if (status === "cancelled") {

    pickupNotificationTitle =
        "❌ Pickup Request Cancelled";

    pickupNotificationMessage =
        `Pickup request #${requestId} has been cancelled by the administrator.`;

}


createAdminNotification(
    pickupNotificationTitle,
    pickupNotificationMessage
);


        return sendJSON(res, 200, {

            success: true,

            message:
                status === "approved"
                    ? "Pickup request approved successfully."
                    : "Pickup request cancelled successfully.",

            status

        });


    } catch (error) {

        console.error(
            "Admin pickup status error:",
            error
        );


        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to update pickup status."

        });

    }

}
/* =========================================
   SUBMIT FEEDBACK
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/feedback"
) {

    try {

        const body = await parseBody(req);

        const userId = Number(body.userId);
        const donationId = Number(body.donationId);
        const rating = Number(body.rating);
        const comment = String(body.comment || "").trim();


        /* VALIDATION */

        if (!userId || !donationId || !rating) {

            return sendJSON(res, 400, {
                success: false,
                message:
                    "User ID, donation ID and rating are required."
            });

        }


        if (rating < 1 || rating > 5) {

            return sendJSON(res, 400, {
                success: false,
                message:
                    "Rating must be between 1 and 5."
            });

        }


        /* CHECK USER */

        const user = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(userId);


        if (!user) {

            return sendJSON(res, 404, {
                success: false,
                message:
                    "User not found."
            });

        }


        /* CHECK DONATION */

        const donation = db.prepare(`
            SELECT
                id,
                status
            FROM donations
            WHERE id = ?
        `).get(donationId);


        if (!donation) {

            return sendJSON(res, 404, {
                success: false,
                message:
                    "Donation not found."
            });

        }


        if (donation.status !== "completed") {

            return sendJSON(res, 400, {
                success: false,
                message:
                    "Feedback can only be submitted after completion."
            });

        }


        /* PREVENT DUPLICATE FEEDBACK */

        const existing = db.prepare(`
            SELECT id
            FROM feedback
            WHERE from_user_id = ?
            AND related_donation_id = ?
        `).get(
            userId,
            donationId
        );


        if (existing) {

            return sendJSON(res, 409, {
                success: false,
                message:
                    "You have already submitted feedback for this donation."
            });

        }


        /* INSERT FEEDBACK */

        const result = db.prepare(`
            INSERT INTO feedback
            (
                from_user_id,
                related_donation_id,
                rating,
                comment
            )
            VALUES (?, ?, ?, ?)
        `).run(
            userId,
            donationId,
            rating,
            comment || null
        );


        return sendJSON(res, 201, {

            success: true,

            message:
                "Feedback submitted successfully.",

            feedbackId:
                Number(result.lastInsertRowid)

        });


    } catch (error) {

        console.error(
            "Feedback submission error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to submit feedback."

        });

    }

}


/* =========================================
   GET ELIGIBLE DONATIONS FOR FEEDBACK
   ========================================= */

if (
    req.method === "GET" &&
    req.url.startsWith("/api/feedback/eligible")
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );

        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const donations = db.prepare(`
            SELECT
                d.id AS donation_id,
                d.food_name,
                d.quantity,
                d.food_type,
                d.location,
                d.status,
                d.created_at

            FROM donations d

            WHERE d.status = 'completed'

            AND (
                d.donor_id = ?

                OR EXISTS (
                    SELECT 1
                    FROM pickup_requests pr

                    JOIN ngos n
                        ON pr.ngo_id = n.id

                    WHERE pr.donation_id = d.id
                    AND n.user_id = ?
                )

                OR EXISTS (
                    SELECT 1
                    FROM pickup_requests pr

                    JOIN volunteers v
                        ON pr.volunteer_id = v.id

                    WHERE pr.donation_id = d.id
                    AND v.user_id = ?
                )
            )

            ORDER BY d.id DESC
        `).all(
            userId,
            userId,
            userId
        );


        return sendJSON(res, 200, {

            success: true,

            donations

        });


    } catch (error) {

        console.error(
            "Eligible feedback donations error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load eligible donations."

        });

    }

}


/* =========================================
   GET USER FEEDBACK
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/feedback"
) {

    try {

        const url =
            new URL(
                req.url,
                `http://localhost:${PORT}`
            );

        const userId =
            url.searchParams.get("userId");


        if (!userId) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID is required."

            });

        }


        const feedback = db.prepare(`
            SELECT

                f.id,

                f.related_donation_id AS donation_id,

                f.rating,

                f.comment,

                f.created_at,

                d.food_name

            FROM feedback f

            LEFT JOIN donations d
                ON f.related_donation_id = d.id

            WHERE f.from_user_id = ?

            ORDER BY f.id DESC
        `).all(userId);


        return sendJSON(res, 200, {

            success: true,

            feedback

        });


    } catch (error) {

        console.error(
            "Get user feedback error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load feedback."

        });

    }

}


/* =========================================
   SUBMIT REPORT
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/reports"
) {

    try {

        const body = await parseBody(req);

        const userId =
            Number(body.userId);

        const donationId =
            Number(body.donationId);

        const reason =
            String(body.reason || "").trim();

        const description =
            String(body.description || "").trim();


        /* VALIDATION */

        if (
            !userId ||
            !donationId ||
            !reason
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "User ID, donation ID and reason are required."

            });

        }


        /* CHECK USER */

        const user = db.prepare(`
            SELECT id
            FROM users
            WHERE id = ?
        `).get(userId);


        if (!user) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "User not found."

            });

        }


        /* CHECK DONATION */

        const donation = db.prepare(`
            SELECT id
            FROM donations
            WHERE id = ?
        `).get(donationId);


        if (!donation) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Donation not found."

            });

        }


        /* CREATE REPORT */

        const result = db.prepare(`
            INSERT INTO reports
            (
                reported_by,
                target_id,
                reason,
                description,
                status
            )
            VALUES (?, ?, ?, ?, 'open')
        `).run(
            userId,
            donationId,
            reason,
            description || null
        );


        return sendJSON(res, 201, {

            success: true,

            message:
                "Report submitted successfully.",

            reportId:
                Number(result.lastInsertRowid)

        });


    } catch (error) {

        console.error(
            "Report submission error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to submit report."

        });

    }

}

/* =========================================
   ADMIN - VERIFICATION / MODERATION
   ========================================= */

/* GET PENDING VERIFICATIONS */

if (
    req.method === "GET" &&
    req.url === "/api/admin/verifications"
) {

    try {

        const users = db.prepare(`
            SELECT
                id,
                name,
                email,
                phone,
                role,
                organization,
                address,
                verification_status,
                created_at
            FROM users
            WHERE role IN ('ngo', 'volunteer')
            ORDER BY id DESC
        `).all();

        return sendJSON(res, 200, {

            success: true,

            users

        });

    } catch (error) {

        console.error(
            "Admin verification error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load verification requests."

        });

    }

}


/* UPDATE USER VERIFICATION */

if (
    req.method === "POST" &&
    req.url === "/api/admin/verify-user"
) {

    try {

        const body =
            await parseBody(req);

        const userId =
            Number(body.userId);

        const status =
            String(
                body.status || ""
            ).toLowerCase();


        const allowedStatuses = [
            "verified",
            "rejected",
            "pending"
        ];


        if (
            !userId ||
            !allowedStatuses.includes(status)
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Invalid user ID or verification status."

            });

        }


        const user =
            db.prepare(`
                SELECT
                    id,
                    role
                FROM users
                WHERE id = ?
            `).get(userId);


        if (!user) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "User not found."

            });

        }


        if (
            !["ngo", "volunteer"].includes(
                user.role
            )
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Only NGO and Volunteer accounts require verification."

            });

        }


        /* UPDATE USER */

        db.prepare(`
            UPDATE users
            SET verification_status = ?
            WHERE id = ?
        `).run(
            status,
            userId
        );
        /* ADMIN NOTIFICATION */

createAdminNotification(
    "🔐 Verification Updated",
    `A ${user.role} account verification status was changed to ${status}.`
);


        /* UPDATE NGO PROFILE */

        if (user.role === "ngo") {

            db.prepare(`
                UPDATE ngos
                SET verification_status = ?
                WHERE user_id = ?
            `).run(
                status,
                userId
            );

        }


        /* UPDATE VOLUNTEER PROFILE */

        if (user.role === "volunteer") {

            db.prepare(`
                UPDATE volunteers
                SET verification_status = ?
                WHERE user_id = ?
            `).run(
                status,
                userId
            );

        }


        return sendJSON(res, 200, {

            success: true,

            message:
                `User verification status changed to ${status}.`

        });


    } catch (error) {

        console.error(
            "Verify user error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to update verification status."

        });

    }

}

/* =========================================
   ADMIN - GET FEEDBACK
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/feedback"
) {

    try {

        const feedback = db.prepare(`
            SELECT

                f.id,

                f.from_user_id AS user_id,

                f.related_donation_id AS donation_id,

                f.rating,

                f.comment,

                f.created_at,

                u.name AS user_name,

                u.email AS user_email,

                d.food_name

            FROM feedback f

            LEFT JOIN users u
                ON f.from_user_id = u.id

            LEFT JOIN donations d
                ON f.related_donation_id = d.id

            ORDER BY f.id DESC

            LIMIT 50
        `).all();


        return sendJSON(res, 200, {

            success: true,

            feedback

        });


    } catch (error) {

        console.error(
            "Admin feedback error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load feedback."

        });

    }

}


/* =========================================
   ADMIN - GET REPORTS
   ========================================= */

if (
    req.method === "GET" &&
    req.url === "/api/admin/reports"
) {

    try {

        const reports = db.prepare(`
            SELECT

                r.id,

                r.reported_by,

                r.target_id AS donation_id,

                r.reason,

                r.description,

                r.status,

                r.resolution,

                r.created_at,

                u.name AS reporter_name,

                u.email AS reporter_email,

                d.food_name

            FROM reports r

            LEFT JOIN users u
                ON r.reported_by = u.id

            LEFT JOIN donations d
                ON r.target_id = d.id

            ORDER BY r.id DESC

            LIMIT 50
        `).all();


        return sendJSON(res, 200, {

            success: true,

            reports

        });


    } catch (error) {

        console.error(
            "Admin reports error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to load reports."

        });

    }

}


/* =========================================
   ADMIN - UPDATE REPORT STATUS
   ========================================= */

if (
    req.method === "POST" &&
    req.url === "/api/admin/report-status"
) {

    try {

        const body =
            await parseBody(req);


        const reportId =
            Number(body.reportId);

        const status =
            String(
                body.status || ""
            ).toLowerCase();

        const resolution =
            String(
                body.resolution || ""
            ).trim();


        const allowedStatuses = [
            "open",
            "reviewed",
            "resolved",
            "rejected"
        ];


        if (
            !reportId ||
            !allowedStatuses.includes(status)
        ) {

            return sendJSON(res, 400, {

                success: false,

                message:
                    "Invalid report ID or status."

            });

        }


        /* CHECK REPORT */

        const report = db.prepare(`
            SELECT id
            FROM reports
            WHERE id = ?
        `).get(reportId);


        if (!report) {

            return sendJSON(res, 404, {

                success: false,

                message:
                    "Report not found."

            });

        }


        /* UPDATE */

        db.prepare(`
            UPDATE reports

            SET
                status = ?,
                resolution = ?

            WHERE id = ?
        `).run(
            status,
            resolution || null,
            reportId
        );


        return sendJSON(res, 200, {

            success: true,

            message:
                "Report status updated successfully."

        });


    } catch (error) {

        console.error(
            "Admin report status error:",
            error
        );

        return sendJSON(res, 500, {

            success: false,

            message:
                "Unable to update report status."

        });

    }

}
    /* =====================================
       NOT FOUND
       ===================================== */

    sendJSON(res, 404, {

        success: false,

        message: "API endpoint not found."

    });

});

/* =========================================
   CREATE DEFAULT ADMIN ACCOUNT
   ========================================= */

async function createDefaultAdmin() {

    try {

        const existingAdmin = db.prepare(`
            SELECT id
            FROM users
            WHERE email = ?
        `).get("admin@foodshare.com");

        if (!existingAdmin) {

            const hashedPassword =
                await hashPassword("Admin@7259");

            db.prepare(`
                INSERT INTO users
                (
                    name,
                    email,
                    phone,
                    password,
                    role,
                    organization,
                    address,
                    verification_status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                "FoodShare Administrator",
                "admin@foodshare.com",
                "9999999999",
                hashedPassword,
                "admin",
                "FoodShare Administration",
                "FoodShare",
                "verified"
            );

            console.log(
                "Default Admin account created successfully."
            );

        } else {

            console.log(
                "Default Admin account already exists."
            );

        }

    } catch (error) {

        console.error(
            "Admin account creation error:",
            error
        );

    }

}

createDefaultAdmin();
server.listen(PORT, () => {

    console.log(
        `FoodShare backend running on port ${PORT}`
    );

});

