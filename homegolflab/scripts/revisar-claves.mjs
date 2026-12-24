// Falla la compilación si en lo que recibe el usuario aparece algo con forma de clave secreta.
// Uso: node scripts/revisar-claves.mjs [carpeta]   (por defecto: dist). No imprime la clave, solo el archivo y el tipo.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PATRONES = {
  'clave de Anthropic': /sk-ant-[A-Za-z0-9_-]{16,}/,
  'clave de OpenAI': /sk-(proj-)?[A-Za-z0-9]{32,}/,
  'clave de Google': /AIza[0-9A-Za-z_-]{35}/,
  'clave de Amazon': /AKIA[0-9A-Z]{16}/,
  'token de GitHub': /gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}/,
  'clave secreta de cobro': /sk_(live|test)_[A-Za-z0-9]{16,}/,
  'llave privada': /-----BEGIN [A-Z ]*PRIVATE KEY-----\s*[A-Za-z0-9+/]{40}/,
};

const carpeta = process.argv[2] ?? 'dist';
const hallazgos = [];
let revisados = 0;
for (const nombre of readdirSync(carpeta, { recursive: true })) {
  const ruta = join(carpeta, nombre);
  if (!statSync(ruta).isFile()) continue;
  revisados++;
  const texto = readFileSync(ruta, 'latin1');
  for (const [tipo, re] of Object.entries(PATRONES)) if (re.test(texto)) hallazgos.push(`${ruta}: ${tipo}`);
}
if (hallazgos.length) {
  console.error(`Posible clave en lo que se publica:\n${hallazgos.join('\n')}`);
  process.exit(1);
}
console.log(`Sin claves en ${carpeta} (${revisados} archivos revisados).`);
