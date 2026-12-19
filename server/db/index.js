//load values from .env file so process.env can read them
require("dotenv").config();

//pulling the pool tool out of pg library
const { Pool } = require("pg");

//creating one pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

//sharing the pool so the other files can use it
module.exports = pool;
