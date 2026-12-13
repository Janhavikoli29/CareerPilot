import fs from 'fs';

const localMongo = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
if (fs.existsSync(localMongo)) {
  process.env.MONGOMS_SYSTEM_BINARY = localMongo;
}
