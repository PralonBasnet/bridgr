const bcrypt = require("bcrypt");
const pool = require("../db");
const jwt = require("jsonwebtoken");

const ALLOWED_SIGNUP_ROLES = ["student", "parent", "tutor"];

const register = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    if (!full_name || !email || !password) {
      return res
        .status(400)
        .json({ message: "full_name, email and password are required" });
    }

    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    const userRole = role || "student";

    if (!ALLOWED_SIGNUP_ROLES.includes(userRole)) {
      return res
        .status(400)
        .json({ message: "Role must be student, parent or tutor" });
    }

    const cleanEmail = email.trim().toLowerCase();

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
            VALUES ( $1, $2, $3, $4)
            RETURNING id, full_name, email, role, created_at`,
      [full_name.trim(), cleanEmail, passwordHash, userRole],
    );

    return res
      .status(201)
      .json({ message: "Registered successfully", user: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ message: "Email is already registered" });
    }
  }
  console.error("Register error:", error.message);
  return res.status(500).json({ message: "Server error" });
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "email and password are required" });
    }

    const cleanEmail = email.trim().toLowerCase();

    const result = await pool.query(
      "SELECT id, full_name, email, password_hash, role FROM users WHERE email = $1",
      [cleanEmail],
    );

    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    return res.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

module.exports = { register, login };
