import express from 'express';
import "dotenv/config"

const app = express();
const APP_PORT = process.env.APP_PORT;

app.get("/", (req, res) => {
    return res.send("Hello, world!");
});

app.listen(APP_PORT);