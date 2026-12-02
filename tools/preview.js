import { serveStatic } from './migration/static-server.js';
const server = await serveStatic('_site', process.env.BASEURL || '/', Number(process.env.PORT || 8080));
console.log(`Preview: ${server.origin}${process.env.BASEURL || '/'}`);
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await server.close(); process.exit(0); });
