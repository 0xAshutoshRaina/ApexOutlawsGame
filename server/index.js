import { networkInterfaces } from 'node:os';
import { createHost } from './host.js';

const host = process.env.HOST || '0.0.0.0';
const port = Number(process.env.PORT || 8787);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT must be between 1 and 65535.');
const addresses = Object.values(networkInterfaces())
  .flat()
  .filter(
    ({ family, internal, address }) =>
      family === 'IPv4' &&
      !internal &&
      (host === '0.0.0.0' || address === host) &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address)
  )
  .map(({ address }) => `http://${address}:${port}`);

const server = createHost({ lan: addresses[0] });
server.on('error', (error) => {
  console.error(`Could not host Apex Outlaws: ${error.message}`);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log('Apex Outlaws / leave this terminal open while racing');
  console.log(`This computer: http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}`);
  for (const address of addresses) console.log(`Same network:  ${address}`);
  console.log('Open Multiplayer, create a room and share the invite. Ctrl+C stops the server.');
});
