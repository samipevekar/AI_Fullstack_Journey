
import Groq from "groq-sdk";
import { configDotenv } from "dotenv";
import fs from "fs";

configDotenv();

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
    timeout: 60000,
    maxRetries: 2
});

async function main() {
    try {

        // 1. Validate API key
        if (!process.env.GROQ_API_KEY) {
            throw new Error("GROQ_API_KEY is missing from .env");
        }

        // 2. Read images
        const imagePaths = ["image.png", "image1.png"];

        const images = imagePaths.map(path => {
            if (!fs.existsSync(path)) {
                throw new Error(`Image not found: ${path}`);
            }

            const buffer = fs.readFileSync(path);

            if (buffer.length === 0) {
                throw new Error(`Image is empty: ${path}`);
            }

            return buffer.toString("base64");
        });

        // 3. Create image content
        const content = [
            {
                type: "text",
                text: "How many images are there and what are they about?"
            },
            ...images.map(base64 => ({
                type: "image_url",
                image_url: {
                    url: `data:image/png;base64,${base64}`
                }
            }))
        ];

        // 4. Send API request
        const response = await groq.chat.completions.create({
            model: "qwen/qwen3.8-27b",
            messages: [
                {
                    role: "user",
                    content
                }
            ],
            stream: true,
            stream_options: {
                include_usage: true
            }
        });

        // 5. Handle streaming response
        let hasContent = false;

        for await (const chunk of response) {

            const text = chunk.choices[0]?.delta?.content;

            if (text) {
                hasContent = true;
                process.stdout.write(text);
            }

            if (chunk.usage) {
                console.log("\n\nToken Usage:", chunk.usage);
            }
        }

        if (!hasContent) {
            console.log("\nAI returned an empty response.");
        }

        console.log("\n\nCompleted!");

    } catch (error) {

        console.error("\nSomething went wrong!");

        // API errors
        if (error.status) {
            console.error("HTTP Status:", error.status);
            console.error("Error:", error.message);

            if (error.status === 401) {
                console.error("Check your Groq API key.");
            }
            else if (error.status === 429) {
                console.error("Rate limit exceeded. Try again later.");
            }
            else if (error.status === 400) {
                console.error("Invalid request. Check your model and input format.");
            }
            else if (error.status >= 500) {
                console.error("Groq server error. Try again later.");
            }
        }

        // File system errors
        else if (error.code === "ENOENT") {
            console.error("Image file not found:", error.message);
        }

        // Network errors
        else if (
            error.code === "ECONNRESET" ||
            error.code === "ETIMEDOUT" ||
            error.code === "ENOTFOUND"
        ) {
            console.error("Network connection problem:", error.message);
        }

        // Other errors
        else {
            console.error(error);
        }
    }
}

main();
