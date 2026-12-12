const call=require('node:child_process').execFileSync
const run=(program,...args)=>call(program,args,{stdio:'inherit'})
run('python','score.py')
for(let i=0;i<1800;i+=450)run(process.execPath,'shoot.cjs','final',String(i),String(i+450))
run(process.execPath,'master.cjs')
