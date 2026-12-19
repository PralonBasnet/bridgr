const pool = require("./index");

async function testConnection() {
  try {
    //asking postgreSQL for time and name of the database
    const result = await pool.query(
      "SELECT NOW() AS time, current_database() AS db",
    );
    console.log("Connected to database:", result.rows[0].db);
    console.log("Database time:", result.rows[0].time);
  } catch (error) {
    console.error("Connection failed:", error.message);
  } finally {
    //closing the pool so the script can finish
    await pool.end();
  }
}

testConnection();
