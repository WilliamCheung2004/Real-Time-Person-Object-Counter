const port = 3000;
const express = require('express');
const app = express();
const path = require('path');

app.use(express.static("public"));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get("/data", (req, res) => {
  res.sendFile(__dirname + "/public/data.html");
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});