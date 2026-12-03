// Crea sul desktop di Windows il collegamento «Kobi» con l'icona a uovo: doppio clic, l'uovo si schiude ed esce Kobi.
//   node crea-collegamento.cjs [percorso di electron.exe]
// Senza argomento usa desktop/node_modules/electron/dist/electron.exe (dopo npm install).
// Scrive anche kobi.ico qui accanto (16, 32, 48 e 256 px, PNG dentro un .ico).
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { execFileSync } = require('node:child_process');
const { pixelUovo } = require('./uovo.cjs');

// PNG minimo: firma, IHDR, IDAT (righe con filtro 0, compresse), IEND
const TAB = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = TAB[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function blocco(tipo, dati) {
  const t = Buffer.from(tipo, 'ascii'), len = Buffer.alloc(4), crc = Buffer.alloc(4);
  len.writeUInt32BE(dati.length);
  crc.writeUInt32BE(crc32(Buffer.concat([t, dati])));
  return Buffer.concat([len, t, dati, crc]);
}
function png(n) {
  const { rgba } = pixelUovo(n);
  const righe = Buffer.alloc((n * 4 + 1) * n);
  for (let y = 0; y < n; y++) rgba.copy(righe, y * (n * 4 + 1) + 1, y * n * 4, (y + 1) * n * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(n, 0); ihdr.writeUInt32BE(n, 4); ihdr[8] = 8; ihdr[9] = 6; // 8 bit, RGBA
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blocco('IHDR', ihdr), blocco('IDAT', zlib.deflateSync(righe)), blocco('IEND', Buffer.alloc(0))]);
}
function ico(misure) {
  const immagini = misure.map(png);
  const testa = Buffer.alloc(6 + 16 * misure.length);
  testa.writeUInt16LE(0, 0); testa.writeUInt16LE(1, 2); testa.writeUInt16LE(misure.length, 4);
  let pos = testa.length;
  misure.forEach((n, i) => {
    const o = 6 + 16 * i;
    testa[o] = n >= 256 ? 0 : n; testa[o + 1] = n >= 256 ? 0 : n; // 0 = 256
    testa.writeUInt16LE(1, o + 4); testa.writeUInt16LE(32, o + 6);
    testa.writeUInt32LE(immagini[i].length, o + 8); testa.writeUInt32LE(pos, o + 12);
    pos += immagini[i].length;
  });
  return Buffer.concat([testa, ...immagini]);
}

const qui = __dirname;
const icona = path.join(qui, 'kobi.ico');
fs.writeFileSync(icona, ico([16, 32, 48, 256]));
console.log('icona:', icona);

const electron = path.resolve(process.argv[2] || path.join(qui, 'node_modules', 'electron', 'dist', 'electron.exe'));
if (!fs.existsSync(electron)) {
  console.error(`Non trovo ${electron}: lancia prima «npm install» qui, oppure passa il percorso di electron.exe.`);
  process.exit(1);
}
// il collegamento lo crea Windows (WScript.Shell); la cartella Desktop la chiede a Windows (funziona anche con OneDrive)
const ps = `
$d = [Environment]::GetFolderPath('Desktop')
$s = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Kobi.lnk'))
$s.TargetPath = $env:KOBI_EXE
$s.Arguments = '"' + $env:KOBI_APP + '"'
$s.WorkingDirectory = $env:KOBI_APP
$s.IconLocation = $env:KOBI_ICO + ',0'
$s.Description = 'Kobi, il collega che ti ferma prima dell''errore'
$s.Save()
Join-Path $d 'Kobi.lnk'`;
const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], {
  env: { ...process.env, KOBI_EXE: electron, KOBI_APP: qui, KOBI_ICO: icona }, encoding: 'utf8',
});
console.log('collegamento:', out.trim());
