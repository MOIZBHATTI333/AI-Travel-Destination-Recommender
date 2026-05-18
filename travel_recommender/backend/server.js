// server.js
const express = require('express');
const { spawn } = require('child_process');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/recommend', (req, res) => {
  // 1) Normalize types
  const userInput = {
    Cost:    Number(req.body.Cost),
    Days:    Number(req.body.Days),
    Nights:  Number(req.body.Nights),
    Month:   req.body.Month,
    Temperature:   req.body.Temperature,
    Landscape:     req.body.Landscape,
    Activities:    req.body.Activities,      // assume array already
    Transport:     req.body.Transport,
    Accommodation: req.body.Accommodation
  };
  console.log('📝  Normalized user input:', userInput);

  // 2) Resolve script path
  const scriptPath = path.join(__dirname, '..', 'model', 'recommend.py');

  // 3) Spawn via the Windows "py" launcher
 const pyPath = 'C:\\Users\\koolt\\AppData\\Local\\Microsoft\\WindowsApps\\python3.11.exe';

const pyProcess = spawn(pyPath, [scriptPath], {
  stdio: ['pipe', 'pipe', 'pipe']
});


  let stdout = '';
  let stderr = '';

  pyProcess.stdout.on('data', chunk => stdout += chunk);
  pyProcess.stderr.on('data', chunk => stderr += chunk);

  pyProcess.on('close', code => {
    if (code !== 0) {
      console.error(`❌ Python exited with code ${code}`);
      console.error(`🐞 stderr:\n${stderr}`);
      return res.status(500).json({
        error:   'Python script error',
        details: stderr.trim()
      });
    }

    try {
      const recommendations = JSON.parse(stdout);
      console.log('✅ Recommendations:', recommendations);
      return res.json({ recommendations });
    } catch (err) {
      console.error('❌ JSON parse error:', err);
      return res.status(500).json({ error: 'Invalid JSON from Python script' });
    }
  });

  // 4) Send the normalized JSON to Python
  pyProcess.stdin.write(JSON.stringify(userInput));
  pyProcess.stdin.end();
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
