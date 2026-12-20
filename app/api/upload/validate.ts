import { SaxesParser } from 'saxes';
import type { Format } from '../../upload/formats';

function staticSvg(data: Buffer) {
  if (data.length > 2 * 1024 * 1024) return false;
  const xml = new TextDecoder('utf-8', { fatal: true }).decode(data);
  const parser = new SaxesParser({ xmlns: true });
  let root = false;
  const reject = () => { throw new Error('Unsafe SVG'); };
  parser.on('doctype', reject);
  parser.on('processinginstruction', reject);
  parser.on('xmldecl', ({encoding}) => {
    if (encoding && !/^utf-8$/i.test(encoding)) reject();
  });
  parser.on('opentag', tag => {
    if (!root && tag.local !== 'svg') reject();
    root = true;
    if (tag.uri !== 'http://www.w3.org/2000/svg' ||
        !/^(svg|g|path|rect|circle|ellipse|line|polyline|polygon|defs|clipPath|mask|linearGradient|radialGradient|stop|title|desc|text|tspan|use|symbol|pattern)$/.test(tag.local)) reject();
    for (const {local, value} of Object.values(tag.attributes)) {
      if (/^(on|style$|base$|src$)/i.test(local) ||
          (local === 'href' && !/^#[\w.-]+$/.test(value)) ||
          /url\s*\(\s*(?!#)|\\|\/\*/i.test(value)) reject();
    }
  });
  parser.write(xml).close();
  return root;
}

export function validContent(data: Buffer, ext: Format): boolean {
  const ascii = (start: number, length: number) => data.toString('latin1', start, start + length);
  const hex = (signature: string) => data.subarray(0, signature.length / 2).toString('hex') === signature;
  if (data.length < 12) return false;
  try {
    switch (ext) {
      case 'svg': return staticSvg(data);
      case 'glb': {
        if (ascii(0, 4) !== 'glTF' || data.readUInt32LE(4) !== 2 ||
            data.readUInt32LE(8) !== data.length || ascii(16, 4) !== 'JSON') return false;
        const end = 20 + data.readUInt32LE(12);
        if (end > data.length || end % 4) return false;
        const model = JSON.parse(data.toString('utf8', 20, end));
        return model?.asset?.version === '2.0' &&
          [...(model.buffers ?? []), ...(model.images ?? [])].every(item => !item.uri || /^data:/i.test(item.uri));
      }
      case 'mov':
      case 'mp4': return ascii(4, 4) === 'ftyp' && data.readUInt32BE(0) >= 16 &&
        data.readUInt32BE(0) <= data.length && /^(isom|iso[2-9]|mp4[12]|avc1|qt  |M4V |dash|MSNV)/.test(ascii(8, 4));
      case 'webm': return hex('1a45dfa3') && ascii(0, 512).includes('webm');
      case 'png': return hex('89504e470d0a1a0a');
      case 'jpg':
      case 'jpeg': return hex('ffd8ff');
      case 'webp': return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP';
      case 'gif': return /^GIF8[79]a/.test(ascii(0, 6));
      case 'pdf': return ascii(0, 5) === '%PDF-';
      case 'mp3': return ascii(0, 3) === 'ID3' || (data[0] === 255 && (data[1] & 224) === 224);
    }
  } catch {
    return false;
  }
}
