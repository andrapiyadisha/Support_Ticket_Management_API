const db = require("../config/db");

exports.createTicket = (req, res) => {
    const { title, description, priority } = req.body;

    if (!title || title.length < 5) {
        return res.status(400).json({
            message: "Title must be atleast 5 character"
        });
    }

    if (!description || description.length < 10) {
        return res.status(400).json({
            message: "Description must be at least 10 characters"
        });
    }

    const allowedPriorities = ["LOW", "MEDIUM", "HIGH"];

    if (priority && !allowedPriorities.includes(priority)) {
        return res.status(400).json({
            message: "Invalid priority value"
        });
    }

    const sql = `
        insert into tickets (title, description, priority, created_by)
        VALUES (?, ?, ?, ?)
    `;

    const finalPriority = priority || "MEDIUM";

    db.query(sql, [title, description, finalPriority, req.user.id], (err, result) => {
        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        res.status(201).json({
            message: "Ticket created successfully",
            ticketId: result.insertId
        });
    });
};

exports.getTickets = (req, res) => {

    const userId = req.user.id;
    const role = req.user.role;

    let sql = `
        select t.id, t.title, t.description, t.status, t.priority,
               t.created_at,
               u.name AS created_by_name,
               a.name AS assigned_to_name
        from tickets t
        join users u ON t.created_by = u.id
        left join users a ON t.assigned_to = a.id
    `;

    let values = [];

    if (role === "SUPPORT") {
        sql += " where t.assigned_to = ?";
        values.push(userId);
    }

    if (role === "USER") {
        sql += " where t.created_by = ?";
        values.push(userId);
    }

    db.query(sql, values, (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "database error"
            });
        }

        res.status(200).json(results);
    });
};

exports.assignTicket = (req, res) => {

    const ticketId = req.params.id;
    const { assigned_to } = req.body;

    if (!assigned_to) {
        return res.status(400).json({
            message: "assigned_to is required"
        });
    }

    const checkTicketQuery = "SELECT * FROM tickets WHERE id = ?";

    db.query(checkTicketQuery, [ticketId], (err, ticketResult) => {

        if (err) {
            return res.status(500).json({ message: "Database error" });
        }

        if (ticketResult.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const checkUserQuery = `
            select u.id, r.name AS role
            from users u
            join roles r ON u.role_id = r.id
            where u.id = ?
        `;

        db.query(checkUserQuery, [assigned_to], (err, userResult) => {

            if (err) {
                return res.status(500).json({ message: "Database error" });
            }

            if (userResult.length === 0) {
                return res.status(404).json({
                    message: "User not found"
                });
            }

            if (userResult[0].role === "USER") {
                return res.status(400).json({
                    message: "Cannot assign ticket to USER role"
                });
            }

            const updateQuery = `
                update tickets
                set assigned_to = ?
                where id = ?
            `;

            db.query(updateQuery, [assigned_to, ticketId], (err) => {

                if (err) {
                    return res.status(500).json({
                        message: "Database error"
                    });
                }

                res.status(200).json({
                    message: "Ticket assign to Successfully"
                });
            });

        });

    });
};

exports.updateStatus = (req, res) => {

    const ticketId = req.params.id;
    const { status } = req.body;

    const allowedStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

    if (!status || !allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid status value"
        });
    }

    const getTicketQuery = "SELECT status FROM tickets WHERE id = ?";

    db.query(getTicketQuery, [ticketId], (err, ticketResult) => {

        if (err) {
            return res.status(500).json({ message: "Database error" });
        }

        if (ticketResult.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const currentStatus = ticketResult[0].status;

        const allowedTransitions = {
            OPEN: "IN_PROGRESS",
            IN_PROGRESS: "RESOLVED",
            RESOLVED: "CLOSED"
        };

        if (allowedTransitions[currentStatus] !== status) {
            return res.status(400).json({
                message: `Invalid status transition from ${currentStatus} to ${status}`
            });
        }

        const updateQuery = `
            update tickets
            set status = ?
            where id = ?
        `;

        db.query(updateQuery, [status, ticketId], (err) => {

            if (err) {
                return res.status(500).json({
                    message: "Database error"
                });
            }

            const logQuery = `
                insert into ticket_status_logs 
                (ticket_id, old_status, new_status, changed_by)
                VALUES (?, ?, ?, ?)
            `;

            db.query(
                logQuery,
                [ticketId, currentStatus, status, req.user.id],
                (err) => {
                    if (err) {
                        return res.status(500).json({
                            message: "Failed to log status change"
                        });
                    }

                    res.status(200).json({
                        message: "Status updated successfully"
                    });
                }
            );
        });
    });
};

exports.deleteTicket = (req, res) => {

    const ticketId = req.params.id;

    const checkQuery = "select id from tickets where id = ?";

    db.query(checkQuery, [ticketId], (err, result) => {

        if (err) {
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.length === 0) {
            return res.status(404).json({
                message: "Ticket not found"
            });
        }

        const deleteQuery = "Delete from tickets where id = ?";

        db.query(deleteQuery, [ticketId], (err) => {

            if (err) {
                return res.status(500).json({
                    message: "database error"
                });
            }

            res.status(200).json({
                message: "Ticket deleted successfully"
            });
        });
    });
};