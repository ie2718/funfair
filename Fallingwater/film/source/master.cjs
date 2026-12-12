const fs=require("fs"),run=require("child_process").execFileSync
for(let i=0;i<1800;i++){
 const file="take/"+i+".jpg"
 const d=fs.readFileSync(file)
 if(d.length<1000||d.readUInt16BE(d.length-2)!==65497)throw Error('Invalid frame '+i)
}
const ff='./node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const probe='./node_modules/@ffprobe-installer/win32-x64/ffprobe.exe'
const target='./Fallingwater-Film.mp4'
const make=(...params)=>run(ff,['-hide_banner','-y','-loglevel','error',...params],{stdio:'inherit'})
console.log('All 1800 frames are present.')
make('-framerate','30','-start_number','0','-i','take/%d.jpg','-i','score.wav',
'-vf','scale=1920:864:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos,pad=1920:1080:0:108:black,setsar=1,format=yuv420p',
'-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60','-c:a','aac','-b:a','256k','-ar','48000','-movflags','+faststart','-metadata','title=Fallingwater | 流水别墅','-t','60',target)
run(probe,['-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,sample_rate,channels:format=duration,size','-of','json',target],{stdio:'inherit'})
make('-i',target,'-vf',"select='eq(n,69)+eq(n,245)+eq(n,1040)+eq(n,1530)',crop=1920:864:0:108,scale=840:378:flags=lanczos,tile=2x2:padding=6:color=0x101613",'-frames:v','1','-q:v','2','./Fallingwater-Preview.jpg')
