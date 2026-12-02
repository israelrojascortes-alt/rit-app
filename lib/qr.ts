/**
 * Generador de códigos QR (modo byte, corrección de errores nivel M, versiones 1 a 10).
 * Adaptado del «QR Code generator library» de Project Nayuki (licencia MIT), reducido a lo que usa la app.
 * Devuelve la matriz de módulos: true = oscuro.
 */
const ECC_POR_BLOQUE = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const NUM_BLOQUES = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const FORMATO_M = 0;

const bit = (x: number, i: number) => ((x >>> i) & 1) !== 0;

function modulosDatos(ver: number): number {
  let r = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const n = Math.floor(ver / 7) + 2;
    r -= (25 * n - 10) * n - 55;
    if (ver >= 7) r -= 36;
  }
  return r;
}
const palabrasDatos = (ver: number) => Math.floor(modulosDatos(ver) / 8) - ECC_POR_BLOQUE[ver] * NUM_BLOQUES[ver];

function mul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}
function divisor(grado: number): number[] {
  const r = new Array<number>(grado).fill(0);
  r[grado - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grado; i++) {
    for (let j = 0; j < r.length; j++) {
      r[j] = mul(r[j], raiz);
      if (j + 1 < r.length) r[j] ^= r[j + 1];
    }
    raiz = mul(raiz, 0x02);
  }
  return r;
}
function resto(datos: number[], div: number[]): number[] {
  const r = div.map(() => 0);
  for (const b of datos) {
    const f = b ^ (r.shift() as number);
    r.push(0);
    div.forEach((c, i) => (r[i] ^= mul(c, f)));
  }
  return r;
}

export function generarQR(texto: string): boolean[][] {
  const bytes = Array.from(new TextEncoder().encode(texto));
  let ver = 1;
  for (; ver <= 10; ver++) {
    const bitsCuenta = ver <= 9 ? 8 : 16;
    if (4 + bitsCuenta + bytes.length * 8 <= palabrasDatos(ver) * 8) break;
  }
  if (ver > 10) throw new Error("Texto demasiado largo para el QR");

  // Segmento en modo byte + terminador + relleno
  const bits: number[] = [];
  const poner = (v: number, n: number) => { for (let i = n - 1; i >= 0; i--) bits.push((v >>> i) & 1); };
  poner(4, 4);
  poner(bytes.length, ver <= 9 ? 8 : 16);
  bytes.forEach((b) => poner(b, 8));
  const capacidad = palabrasDatos(ver) * 8;
  poner(0, Math.min(4, capacidad - bits.length));
  poner(0, (8 - (bits.length % 8)) % 8);
  for (let p = 0xec; bits.length < capacidad; p ^= 0xec ^ 0x11) poner(p, 8);
  const datos: number[] = [];
  for (let i = 0; i < bits.length; i += 8) datos.push(parseInt(bits.slice(i, i + 8).join(""), 2));

  // Corrección de errores e intercalado de bloques
  const nBloques = NUM_BLOQUES[ver];
  const eccLen = ECC_POR_BLOQUE[ver];
  const total = Math.floor(modulosDatos(ver) / 8);
  const cortos = nBloques - (total % nBloques);
  const largoCorto = Math.floor(total / nBloques);
  const div = divisor(eccLen);
  const bloques: number[][] = [];
  for (let i = 0, k = 0; i < nBloques; i++) {
    const dat = datos.slice(k, k + largoCorto - eccLen + (i < cortos ? 0 : 1));
    k += dat.length;
    const ecc = resto(dat, div);
    if (i < cortos) dat.push(0);
    bloques.push(dat.concat(ecc));
  }
  const palabras: number[] = [];
  for (let i = 0; i < bloques[0].length; i++)
    bloques.forEach((b, j) => { if (i !== largoCorto - eccLen || j >= cortos) palabras.push(b[i]); });

  const n = ver * 4 + 17;
  const base = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fija = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const fijar = (x: number, y: number, v: boolean) => { base[y][x] = v; fija[y][x] = true; };

  for (let i = 0; i < n; i++) { fijar(6, i, i % 2 === 0); fijar(i, 6, i % 2 === 0); }
  const buscador = (x: number, y: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < n && yy >= 0 && yy < n) fijar(xx, yy, d !== 2 && d !== 4);
      }
  };
  buscador(3, 3); buscador(n - 4, 3); buscador(3, n - 4);
  if (ver > 1) {
    const num = Math.floor(ver / 7) + 2;
    const paso = Math.ceil((ver * 4 + 4) / (num * 2 - 2)) * 2;
    const pos = [6];
    for (let p = n - 7; pos.length < num; p -= paso) pos.splice(1, 0, p);
    pos.forEach((x, i) => pos.forEach((y, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === num - 1) || (i === num - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) fijar(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  const formato = (m: boolean[][], marca: number) => {
    const d = (FORMATO_M << 3) | marca;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412;
    const s = (x: number, y: number, v: boolean) => { m[y][x] = v; fija[y][x] = true; };
    for (let i = 0; i <= 5; i++) s(8, i, bit(b, i));
    s(8, 7, bit(b, 6)); s(8, 8, bit(b, 7)); s(7, 8, bit(b, 8));
    for (let i = 9; i < 15; i++) s(14 - i, 8, bit(b, i));
    for (let i = 0; i < 8; i++) s(n - 1 - i, 8, bit(b, i));
    for (let i = 8; i < 15; i++) s(8, n - 15 + i, bit(b, i));
    s(8, n - 8, true);
  };
  formato(base, 0); // reserva el área de formato
  if (ver >= 7) {
    let r = ver;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (ver << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3), c = Math.floor(i / 3);
      fijar(a, c, bit(b, i)); fijar(c, a, bit(b, i));
    }
  }

  // Ubicación de los datos en zigzag
  let i = 0;
  for (let der = n - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let v = 0; v < n; v++)
      for (let j = 0; j < 2; j++) {
        const x = der - j;
        const y = ((der + 1) & 2) === 0 ? n - 1 - v : v;
        if (!fija[y][x] && i < palabras.length * 8) { base[y][x] = bit(palabras[i >>> 3], 7 - (i & 7)); i++; }
      }
  }

  // Prueba las 8 máscaras y deja la de menor penalización
  const invertir = (m: number, x: number, y: number) =>
    [(x + y) % 2, y % 2, x % 3, (x + y) % 3, (Math.floor(x / 3) + Math.floor(y / 2)) % 2, ((x * y) % 2) + ((x * y) % 3), (((x * y) % 2) + ((x * y) % 3)) % 2, (((x + y) % 2) + ((x * y) % 3)) % 2][m] === 0;
  let mejor: boolean[][] = base;
  let mejorPena = Infinity;
  for (let m = 0; m < 8; m++) {
    const q = base.map((fila, y) => fila.map((v, x) => (!fija[y][x] && invertir(m, x, y) ? !v : v)));
    formato(q, m);
    const pena = penalizacion(q);
    if (pena < mejorPena) { mejorPena = pena; mejor = q; }
  }
  return mejor;
}

function penalizacion(m: boolean[][]): number {
  const n = m.length;
  let p = 0;
  let oscuros = 0;
  for (let a = 0; a < n; a++) {
    for (const eje of [0, 1]) {
      let corrida = 1;
      for (let b = 1; b < n; b++) {
        const v = eje ? m[b][a] : m[a][b];
        const ant = eje ? m[b - 1][a] : m[a][b - 1];
        if (v === ant) { corrida++; if (corrida === 5) p += 3; else if (corrida > 5) p++; }
        else corrida = 1;
      }
    }
    for (let b = 0; b < n; b++) if (m[a][b]) oscuros++;
  }
  for (let y = 0; y < n - 1; y++)
    for (let x = 0; x < n - 1; x++) {
      const c = m[y][x];
      if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) p += 3;
    }
  const total = n * n;
  p += Math.ceil(Math.abs(oscuros * 20 - total * 10) / total - 1) * 10;
  return p;
}
