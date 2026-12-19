const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../db");

// Admin is not allowed here, admins are created in the database.
const ALLOWED_SIGNUP_ROLES = ["student", "parent", "tutor"];

// Create a new user account.
const register = async (req, res) => {
  try {
    const { full_name, email, password, role } = req.body;

    // Check that all required fields were sent.
    if (!full_name || !email || !password) {
      return res
        .status(400)
        .json({ message: "full_name, email and password are required" });
    }

    // Short passwords are easy to guess.
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters" });
    }

    // Use student if no role was sent.
    const userRole = role || "student";

    // Reject any role that is not in the allowed list.
    if (!ALLOWED_SIGNUP_ROLES.includes(userRole)) {
      return res
        .status(400)
        .json({ message: "Role must be student, parent or tutor" });
    }

    // Lowercase the email so the same address is never stored twice.
    const cleanEmail = email.trim().toLowerCase();

    // Hash the password, 10 is the number of salt rounds.
    const passwordHash = await bcrypt.hash(password, 10);

    // Save the user. The $1 placeholders prevent SQL injection.
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, full_name, email, role, created_at`,
      [full_name.trim(), cleanEmail, passwordHash, userRole],
    );

    return res
      .status(201)
      .json({ message: "Registered successfully", user: result.rows[0] });
  } catch (error) {
    // 23505 means the email already exists.
    if (error.code === "23505") {
      return res.status(409).json({ message: "Email is already registered" });
    }
    console.error("Register error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

// Check the email and password and give back a token.
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "email and password are required" });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Find the user by email.
    const result = await pool.query(
      "SELECT id, full_name, email, password_hash, role FROM users WHERE email = $1",
      [cleanEmail],
    );

    const user = result.rows[0];

    // Same message for a wrong email and a wrong password.
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Compare the typed password with the saved hash.
    const passwordMatches = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Create a token that lasts 7 days. Only id and role go inside.
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" },
    );

    // Send the user details without the password hash.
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
