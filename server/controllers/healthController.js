const checkHealth = (req, res) => {
  res.json({ status: "ok", message: "Bridgr API is running" });
};

module.exports = { checkHealth };
