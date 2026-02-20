const express = require('express');
const app = express();

const PORT = 3000;

app.use(express.json());

app.post('/register', (req, res) => {
    console.log('Worker registrado:', req.body);
    res.json({ message: 'Registrado correctamente' });
});

app.post('/pulse', (req, res) => {
    console.log('Pulso recibido de:', req.body.id);
    res.json({ message: 'Pulso recibido' });
});

app.get('/', (req, res) => {
    res.send('Coordinador activo');
});

app.listen(PORT, () => {
    console.log(`Coordinador corriendo en puerto ${PORT}`);
});