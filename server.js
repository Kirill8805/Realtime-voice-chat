const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors({ origin: '*' }));
app.use(express.text({ type: ['application/sdp', 'text/plain'] }));
app.use(express.json());
app.use(express.static(__dirname));

// Your open AI API
const OPENAI_API_KEY = 'sk-proj-...';

const SESSION_CONFIG = JSON.stringify({
    type: "realtime",
    model: "gpt-realtime-2",
    audio: {
        output: { voice: "ash" }
    },
    instructions: "Ты тренер по продажам. Ты как будто клиент я тебе буду продавать банковские услуги задай мне по очереди 3 вопроса. Пример: Здравствуйте какие у вас есть услуги и так далее. потом оцени меня по 5 бальной шкале"
});

// Браузер присылает SDP → сервер проксирует к OpenAI → возвращает SDP answer
app.post('/api/session', async (req, res) => {
    try {
        console.log("Получен SDP от браузера, отправка в OpenAI...");

        const fd = new FormData();
        fd.set("sdp", req.body);          // SDP offer от браузера
        fd.set("session", SESSION_CONFIG); // конфигурация сессии

        const response = await fetch("https://api.openai.com/v1/realtime/calls", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${OPENAI_API_KEY}`,
            },
            body: fd
        });

        if (!response.ok) {
            const err = await response.text();
            console.error("Ошибка OpenAI:", err);
            return res.status(response.status).send(err);
        }

        const sdpAnswer = await response.text();
        console.log("SDP answer получен от OpenAI");
        res.send(sdpAnswer);

    } catch (error) {
        console.error("Ошибка сервера:", error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(3000, () => {
    console.log('Сервер запущен: http://localhost:3000');
});