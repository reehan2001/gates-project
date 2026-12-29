/*
 * Reads the first sheet of an .xlsx file in the browser. An .xlsx file is a zip of XML files, so
 * this needs no extra package. It reads values only: formulas, macros and links never run.
 */

export interface SheetRow {
  /** The row number shown in Excel. */
  line: number;
  cells: string[];
}

/** Stops a small file from unpacking into something huge. */
const MAX_UNPACKED = 50 * 1024 * 1024;
const MAX_COLUMNS = 1000;

async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  const stream = new DecompressionStream('deflate-raw');
  const writer = stream.writable.getWriter();
  // Broken data also makes reading fail below, which is where it is handled.
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.length;
    if (size > MAX_UNPACKED) throw new Error('The file is too large when unpacked.');
    chunks.push(part.value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return all;
}

/** Finds the files in a zip. Returns a function that unpacks one of them as XML. */
function openZip(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end -= 1;
  if (end < 0) throw new Error('Not a zip file.');

  const entries = new Map<string, { method: number; size: number; start: number }>();
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0; left -= 1) {
    const nameLength = view.getUint16(at + 28, true);
    const header = view.getUint32(at + 42, true);
    entries.set(new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength)), {
      method: view.getUint16(at + 10, true),
      size: view.getUint32(at + 20, true),
      start: header + 30 + view.getUint16(header + 26, true) + view.getUint16(header + 28, true),
    });
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }

  return async (name: string): Promise<Document | null> => {
    const entry = entries.get(name);
    if (!entry) return null;
    const packed = new Uint8Array(buffer, entry.start, entry.size);
    const bytes = entry.method === 0 ? packed : await inflate(packed);
    const xml = new DOMParser().parseFromString(new TextDecoder().decode(bytes), 'text/xml');
    if (xml.getElementsByTagName('parsererror').length > 0) throw new Error('Broken XML.');
    return xml;
  };
}

const all = (parent: Document | Element, name: string) => [
  ...parent.getElementsByTagNameNS('*', name),
];

/** The text of a cell or shared string, without the reading guides used in Japanese. */
const textOf = (element: Element) =>
  all(element, 't')
    .filter(({ parentElement }) => parentElement?.localName !== 'rPh')
    .map(({ textContent }) => textContent)
    .join('');

/** Turns "AB12" into 27, counting columns from 0. */
function columnOf(reference: string): number {
  const letters = /^[A-Z]+/.exec(reference)?.[0] ?? 'A';
  return [...letters].reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

export async function readXlsx(buffer: ArrayBuffer): Promise<SheetRow[]> {
  const open = openZip(buffer);
  const [workbook, links] = await Promise.all([
    open('xl/workbook.xml'),
    open('xl/_rels/workbook.xml.rels'),
  ]);
  const first = workbook && all(workbook, 'sheet')[0];
  const id =
    first && [...first.attributes].find(({ localName, prefix }) => localName === 'id' && prefix);
  const target =
    links &&
    all(links, 'Relationship')
      .find((link) => link.getAttribute('Id') === id?.value)
      ?.getAttribute('Target');
  const sheet = target && (await open(target.startsWith('/') ? target.slice(1) : `xl/${target}`));
  if (!sheet) throw new Error('No sheet found.');

  const strings = await open('xl/sharedStrings.xml');
  const shared = strings ? all(strings, 'si').map(textOf) : [];

  function valueOf(cell: Element): string {
    const type = cell.getAttribute('t');
    if (type === 'inlineStr') return textOf(cell);
    const value = all(cell, 'v')[0]?.textContent ?? '';
    if (type === 's') return shared[Number(value)] ?? '';
    // Excel stores 0.3 as 0.30000000000000004, so numbers are cut to the 15 digits it shows.
    if (!type || type === 'n') return value && String(Number(Number(value).toPrecision(15)));
    return value;
  }

  return all(sheet, 'row')
    .map((row, index) => {
      const cells: string[] = [];
      for (const [position, cell] of all(row, 'c').entries()) {
        const reference = cell.getAttribute('r');
        const column = reference ? columnOf(reference) : position;
        if (column < MAX_COLUMNS) cells[column] = valueOf(cell).trim();
      }
      return {
        line: Number(row.getAttribute('r') ?? index + 1),
        cells: Array.from(cells, (value) => value ?? ''),
      };
    })
    .filter(({ cells }) => cells.some(Boolean));
}
