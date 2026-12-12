import fs from 'node:fs';
export const data = {
  ...JSON.parse(fs.readFileSync('data/world.json')),
  maps: JSON.parse(fs.readFileSync('data/maps.json')),
};
