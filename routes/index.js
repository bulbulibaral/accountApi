const express = require("express");
const router = express.Router();

router.use("/users", require("./users.routes"));

router.get("/health", (req, res) => {
  res.send("OK");
});

module.exports = router;