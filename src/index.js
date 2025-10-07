import express from 'express';
import "dotenv/config"
import cors from "cors";
import { GoogleGenerativeAI } from '@google/generative-ai';
import { readFile } from "fs";

const app = express();
const APP_PORT = process.env.APP_PORT;

app.use(cors());
app.use(express.json());

let prompt = ``;

// load the prompt in memory
readFile("./src/prompt.md", 'utf-8', (err, data) => {
    if (err) {
        console.error('Error reading file:', err);
        return;
    }

    prompt = data;
});

prompt = prompt.trim();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
console.log("Using Gemini API key:", Boolean(process.env.GEMINI_API_KEY));
// Configura el modelo (elige pro/flash según costo/latencia)
const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash", // o "gemini-1.5-flash"
    systemInstruction:
        "You are a receipt/invoice parser. Extract structured fields reliably.",
    generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
            type: 'object',
            properties: {
                merchant: { type: 'string', nullable: true },
                date: { type: 'string', description: "YYYY-MM-DD", nullable: true },
                currency: { type: 'string', nullable: true },
                total: { type: 'number', nullable: true },
                items: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            name: { type: 'string' },
                            quantity: { type: 'integer' },
                            unit_price: { type: 'number' },
                            line_total: { type: 'number' },
                        },
                        required: ["name"],
                    },
                },
            },
            required: ["items"],
        },
        temperature: 0.2,
    },
});

app.post("/parse-receipt", async (req, res) => {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: "text is required" });

    let finalPrompt = prompt + "\n\nText to Parse:\n\n" + text;
    console.log(finalPrompt);

    try {
        const result = await model.generateContent(prompt);
        const raw = result.response.text();
        const json = JSON.parse(raw);
        return res.json(json);
    } catch (err) {
        console.error("Gemini error:", err);
        return res.status(500).json({ error: "Gemini parse failed" });
    }
});

app.get("/", (req, res) => {
    return res.send("Hello, world!");
});

app.listen(APP_PORT, () => console.log(`AI parser on port http://127.0.0.1:${APP_PORT}`));