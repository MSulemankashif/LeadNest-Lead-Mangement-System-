const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`[LeadNest] MongoDB connected → ${conn.connection.host}`);
  } catch (err) {
    console.error(`[LeadNest] MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
