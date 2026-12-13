const {parentPort,workerData}=require('worker_threads')
const {repair}=require('./pack')
repair(workerData.root,workerData.pak,require('../../../manifest.local.json'),n=>parentPort.postMessage(n))
