const db = require("../config/db");

exports.addComment = (req, res) => {

    const ticketId = req.params.id;
    const { comment } = req.body;
    const userId = req.user.id;
    const role = req.user.role;

    if (!comment) {
        return res.status(400).json({ message: "Comment is required" });
    }

    const ticketQuery = `
        select created_by, assigned_to
        FROM tickets
        where id = ?
    `;

    db.query(ticketQuery, [ticketId], (err, ticketResult) => {

        if (err) {
            console.error("DB ERROR:", err);
            return res.status(500).json({ message: err.message });
        }

        if (ticketResult.length === 0) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        const ticket = ticketResult[0];

        const isManager = role === "MANAGER";
        const isSupportAssigned =
            role === "SUPPORT" &&
            Number(ticket.assigned_to) === Number(userId);

        const isOwner =
            role === "USER" &&
            Number(ticket.created_by) === Number(userId);

        if (!isManager && !isSupportAssigned && !isOwner) {
            return res.status(403).json({ message: "Forbidden" });
        }

        const insertQuery = `
            insert into ticket_comments (ticket_id, user_id, comment)
            values (?, ?, ?)
        `;

        db.query(insertQuery, [ticketId, userId, comment], (err) => {
            if (err) {
                console.error("DB ERROR:", err);
                return res.status(500).json({ message: err.message });
            }

            res.status(201).json({ message: "Comment added successfully" });
        });

    });
};

exports.getComments = (req, res) => {

    const ticketId = req.params.id;
    const userId = req.user.id;
    const role = req.user.role;

    const ticketQuery = `
        select created_by, assigned_to
        from tickets
        where id = ?
    `;

    db.query(ticketQuery, [ticketId], (err, ticketResult) => {

        if (err) return res.status(500).json({ message: "Database error" });

        if (ticketResult.length === 0) {
            return res.status(404).json({ message: "Ticket not found" });
        }

        const ticket = ticketResult[0];

        if (
            role !== "MANAGER" &&
            !(role === "SUPPORT" && ticket.assigned_to === userId) &&
            !(role === "USER" && ticket.created_by === userId)
        ) {
            return res.status(403).json({ message: "Forbidden" });
        }

        const commentQuery = `
            SELECT c.id, c.comment, c.created_at, u.name
            FROM ticket_comments c
            JOIN users u ON c.user_id = u.id
            WHERE c.ticket_id = ?
        `;

        db.query(commentQuery, [ticketId], (err, results) => {
            if (err) return res.status(500).json({ message: "Database error" });

            res.status(200).json(results);
        });

    });
};

exports.updateComment = (req, res) => {

    const commentId = req.params.id;
    const { comment } = req.body;
    const userId = req.user.id;
    const role = req.user.role;

    const query = `
        SELECT user_id FROM ticket_comments WHERE id = ?
    `;

    db.query(query, [commentId], (err, result) => {

        if (err) return res.status(500).json({ message: "Database error" });

        if (result.length === 0) {
            return res.status(404).json({ message: "Comment not found" });
        }

        if (role !== "MANAGER" && result[0].user_id !== userId) {
            return res.status(403).json({ message: "Forbidden" });
        }

        const updateQuery = `
            UPDATE ticket_comments SET comment = ? WHERE id = ?
        `;

        db.query(updateQuery, [comment, commentId], (err) => {
            if (err) return res.status(500).json({ message: "Database error" });

            res.status(200).json({ message: "Comment updated successfully" });
        });

    });
};

exports.deleteComment = (req, res) => {

    const commentId = req.params.id;
    const userId = req.user.id;
    const role = req.user.role;

    const query = `
        SELECT user_id FROM ticket_comments WHERE id = ?
    `;

    db.query(query, [commentId], (err, result) => {

        if (err) {
            console.error("DB ERROR:", err);
            return res.status(500).json({ message: "Database error" });
        }

        if (result.length === 0) {
            return res.status(404).json({ message: "Comment not found" });
        }

        if (role !== "MANAGER" && result[0].user_id !== userId) {
            return res.status(403).json({ message: "Forbidden" });
        }

        db.query("DELETE FROM ticket_comments WHERE id = ?", [commentId], (err) => {
            if (err) return res.status(500).json({ message: "Database error" });

            res.status(200).json({ message: "Comment deleted successfully" });
        });

    });
};