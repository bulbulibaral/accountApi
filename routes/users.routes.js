const express = require("express");
const router = express.Router();
const userController = require("../controllers/users.controller");

router.post("/register", userController.registerUser);
router.post("/login", userController.loginUser);
router.get("/:uuid", userController.getUserByUuid);
router.get("/", userController.getAllUsers);
router.post("/logout", userController.logoutUser);
router.post("/refresh", userController.getRefreshToken);

module.exports = router;