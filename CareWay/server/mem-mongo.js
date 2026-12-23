// مؤقت للتجربة: مونجو في الذاكرة على بورت ثابت
const { MongoMemoryServer } = require('mongodb-memory-server');
(async () => {
    const m = await MongoMemoryServer.create({ instance: { port: 27099, dbName: 'careway' } });
    console.log('MEM_MONGO', m.getUri('careway'));
    process.on('SIGTERM', async () => { await m.stop(); process.exit(0); });
    setInterval(() => {}, 1 << 30);
})();
