const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

test('connects to in-memory MongoDB and can read/write a document', async () => {
  const Scratch = mongoose.model('Scratch', new mongoose.Schema({ label: String }));
  await Scratch.create({ label: 'ok' });
  const found = await Scratch.findOne({ label: 'ok' });
  expect(found.label).toBe('ok');
});
