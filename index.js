const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.argv[2];
const COORDINADOR_URL = process.argv[3];
const PUUBLIC_URL = process.argv[4];
const PULSE_INTERVAL = 2000;

if (!PORT || !COORDINADOR_URL || !PUUBLIC_URL) {
    console.log("Uso: node index.js <PUERTO> <URL_COORDINADOR> <URL_PUBLICA>");
    process.exit(1);
}

const id = crypto.randomUUID();

let coordinatorStatus = "Desconocido";
let lastHeartbeat = null;

app.use(cors());
app.use(express.json());

app.get('/status', (req, res) => {
    res.json({
        worker: {
            id,
            port: PORT,
            publicUrl: PUUBLIC_URL,
            pulseInterval: PULSE_INTERVAL,
            timestamp: Date.now()
        },
        coordinator: {
            url: COORDINADOR_URL,
            status: coordinatorStatus,
            lastHeartbeat
        }
    });
});

app.get('/', (req, res) => {
    res.send(`<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Worker Info</title>
<style>
body { font-family: Arial; margin: 20px; background-color: #f5f5f5; }
table { border-collapse: collapse; background: white; width: 50%; }
td, th { border: 1px solid #ccc; padding: 8px 12px; }
th { background-color: #ddd; text-align: left; }
#error { color: red; display: none; }
</style>
</head>
<body>

<h1>Informacion del Worker</h1>
<p id="error">Error: no se pudo obtener la informacion</p>

<h2>Worker</h2>
<table>
<tr><th>ID</th><td id="wId">cargando...</td></tr>
<tr><th>Puerto</th><td id="wPort">cargando...</td></tr>
<tr><th>URL Publica</th><td id="wUrl">cargando...</td></tr>
<tr><th>Intervalo heartbeat</th><td id="wInterval">cargando...</td></tr>
<tr><th>Timestamp</th><td id="wTs">cargando...</td></tr>
</table>

<h2>Coordinador</h2>
<table>
<tr><th>URL</th><td id="cUrl">cargando...</td></tr>
<tr><th>Estado</th><td id="cEstado">cargando...</td></tr>
<tr><th>Ultimo heartbeat</th><td id="cHb">cargando...</td></tr>
</table>

<p id="ultimaAct">Ultima actualizacion: -</p>

<script>
async function actualizar() {
    try {
        const resp = await fetch('/status');
        const data = await resp.json();

        document.getElementById('error').style.display = 'none';

        document.getElementById('wId').textContent = data.worker.id;
        document.getElementById('wPort').textContent = data.worker.port;
        document.getElementById('wUrl').textContent = data.worker.publicUrl;
        document.getElementById('wInterval').textContent = data.worker.pulseInterval + ' ms';
        document.getElementById('wTs').textContent = new Date(data.worker.timestamp).toLocaleString();

        document.getElementById('cUrl').textContent = data.coordinator.url;
        document.getElementById('cEstado').textContent = data.coordinator.status;

        if (data.coordinator.lastHeartbeat) {
            document.getElementById('cHb').textContent =
                new Date(data.coordinator.lastHeartbeat).toLocaleString();
        } else {
            document.getElementById('cHb').textContent = 'Nunca';
        }

        document.getElementById('ultimaAct').textContent =
            'Ultima actualizacion: ' + new Date().toLocaleString();

    } catch (e) {
        document.getElementById('error').style.display = 'block';
    }
}

actualizar();
setInterval(actualizar, 2000);
</script>

</body>
</html>`);
});

async function register() {
    try {
        await fetch(`${COORDINADOR_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, url: PUUBLIC_URL })
        });
        coordinatorStatus = "Conectado";
        console.log("Registrado correctamente");
    } catch (error) {
        coordinatorStatus = "Error";
        console.log("Error al registrar:", error);
    }
}

async function sendPulse() {
    try {
        await fetch(`${COORDINADOR_URL}/pulse`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        coordinatorStatus = "Conectado";
        lastHeartbeat = Date.now();
        console.log("Pulso enviado correctamente");
    } catch (error) {
        coordinatorStatus = "Error";
        console.log("Error al enviar pulso:", error);
    }
}

app.listen(PORT, async () => {
    console.log(`Worker ${id} corriendo en el puerto ${PORT}`);
    await register();
    setInterval(sendPulse, PULSE_INTERVAL);
});