const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticketController");
const auth = require("../middleware/auth");
const rbac = require("../middleware/rbac");

router.post("/", auth, rbac(["USER", "MANAGER"]), ticketController.createTicket);
router.get("/", auth, ticketController.getTickets);
router.patch("/:id/assign", auth, rbac(["USER", "MANAGER"]), ticketController.assignTicket);
router.patch("/:id/status", auth, rbac(["USER", "MANAGER"]), ticketController.updateStatus);
router.delete("/:id", auth, rbac(["MANAGER"]),ticketController.deleteTicket);

module.exports = router;
