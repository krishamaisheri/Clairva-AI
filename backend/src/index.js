import express from 'express'
import connectDB from './db/db.js'
import dotenv from 'dotenv'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import authRoutes from './routes/auth.route.js'
import patientRoutes from './routes/patient.route.js'
import hospitalRoutes from './routes/hospital.route.js'
import resourceRoutes from './routes/resource.route.js'

dotenv.config({
  path: './.env'
})

const app = express()
const port = process.env.PORT || 8000;

app.use(express.json());
app.use(express.urlencoded({ extended: true}));
app.use(express.static("public"));
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  })
);


app.use("/auth", authRoutes);
app.use("/patient", patientRoutes);
app.use("/hospital", hospitalRoutes);
app.use("/resource", resourceRoutes);

// Catch malformed JSON / other body-parser errors before they hit Express's
// default (stack-trace-leaking) error handler.
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return res.status(400).json({ message: "Malformed request body" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ message: "Internal Server Error" });
});

  connectDB()
.then(() => {
  app.listen(port, () => {
    console.log(`Server is runnig at port : ${port}`);
  })
})
.catch((err) => {
  console.log("MongoDB connection Failed !!", err);
})

