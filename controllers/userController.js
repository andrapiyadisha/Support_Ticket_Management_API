const db = require("../config/db");
const bcrypt = require("bcryptjs");

exports.createUser = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    const roleQuery = "SELECT id FROM roles WHERE name = ?";
    db.query(roleQuery, [role], async (err, roleResult) => {
        if (err) return res.status(500).json({ message: "Database error" });

        if (roleResult.length === 0) {
            return res.status(400).json({
                message: "Invalid role"
            });
        }

        const role_id = roleResult[0].id;

        const hashedPassword = await bcrypt.hash(password, 10);

        const insertQuery = `
            INSERT INTO users (name, email, password, role_id)
            VALUES (?, ?, ?, ?)
        `;

        db.query(insertQuery, [name, email, hashedPassword, role_id], (err) => {
            if (err) {
                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(400).json({
                        message: "Email already exists"
                    });
                }
                return res.status(500).json({ message: "Database error" });
            }

            res.status(201).json({
                message: "User created successfully"
            });
        });
    });
};

exports.getUsers = (req, res) => {

    const sql = `
        SELECT u.id, u.name, u.email, r.name AS role, u.created_at
        FROM users u
        JOIN roles r ON u.role_id = r.id
    `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        res.status(200).json(results);
    });
};