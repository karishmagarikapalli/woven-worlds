import http from 'node:http';
import { readFile } from 'node:fs/promises';
const files = new Set(['index.html', 'styles.css', 'app.js', 'core.js', 'assets/mark.svg', 'data/textiles.js']);
const types = { html: 'text/html', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml' };
const port = Number(process.env.PORT || 4178);
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new RangeError('PORT must be an integer from 0 to 65535.');
const server = http.createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!files.has(file)) { response.writeHead(404).end('Not found'); return; }
  try {
    const content = await readFile(new URL(`../${file}`, import.meta.url));
    response.writeHead(200, { 'Content-Type': `${types[file.split('.').at(-1)]}; charset=utf-8`, 'Cache-Control': 'no-store' }).end(content);
  } catch (error) {
    console.error(`Preview failed for ${file}: ${error.message}`);
    response.writeHead(500).end('Preview file unavailable');
  }
});
server.listen(port, '127.0.0.1', () => console.log(`Woven Worlds ready at http://127.0.0.1:${server.address().port}/`));
