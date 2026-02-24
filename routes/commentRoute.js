const express = require("express");
const router = express.Router();
const commentController = require("../controllers/commentController");
const auth = require("../middleware/auth");

router.post("/tickets/:id/comments", auth, commentController.addComment);
router.get("/tickets/:id/comments", auth, commentController.getComments);

router.patch("/comments/:id", auth, commentController.updateComment);
router.delete("/comments/:id", auth, commentController.deleteComment);

module.exports = router;