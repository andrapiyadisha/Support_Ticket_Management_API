const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const auth = require("../middleware/auth");
const rbac = require("../middleware/rbac");

router.post("/", auth, rbac(["MANAGER"]), userController.createUser);
router.get("/", auth, rbac(["MANAGER"]), userController.getUsers);

module.exports = router;