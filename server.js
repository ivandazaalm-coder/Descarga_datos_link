const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

// Carpeta donde se guardarán los archivos subidos
const UPLOADS_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Configuración de multer para guardar con un nombre seguro
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 } // Límite de 20 MB por archivo
});

app.use(express.static(path.join(__dirname, "public")));

// Listar archivos disponibles
app.get("/api/files", (req, res) => {
  fs.readdir(UPLOADS_DIR, (err, files) => {
    if (err) {
      return res.status(500).json({ ok: false, error: "Error al leer los archivos." });
    }
    const list = files.map((filename) => {
      const stats = fs.statSync(path.join(UPLOADS_DIR, filename));
      return {
        filename,
        displayName: filename.replace(/^\d+-/, ""),
        sizeKB: (stats.size / 1024).toFixed(1)
      };
    });
    res.json({ ok: true, files: list });
  });
});

// Subir un archivo nuevo
app.post("/api/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ ok: false, error: "No se seleccionó ningún archivo." });
  }
  res.json({ ok: true, filename: req.file.filename });
});

// Descargar un archivo
app.get("/api/download/:filename", (req, res) => {
  const safeFile = path.basename(req.params.filename);
  const filePath = path.join(UPLOADS_DIR, safeFile);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("Archivo no encontrado.");
  }

  const downloadName = safeFile.replace(/^\d+-/, "");
  res.download(filePath, downloadName);
});

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
