const {parentPort,workerData}=require('worker_threads')
const {repair}=require('./pack')
const path=require('path'),fs=require('fs')
const extra=path.resolve(__dirname,'../../../supplement.json')
if(fs.existsSync(extra)){
 const list=JSON.parse(fs.readFileSync(extra,'utf8'))
 repair(workerData.root,path.join(path.dirname(workerData.pak),'rmc-017.pak'),list,n=>parentPort.postMessage(n*0.4),true)
}
repair(workerData.root,workerData.pak,require('../../../manifest.local.json'),n=>parentPort.postMessage(fs.existsSync(extra)?0.4+0.6*n:n))