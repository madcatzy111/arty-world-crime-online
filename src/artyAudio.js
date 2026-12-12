export function createArtyAudio(){
  let context=null,master=null,ambientGain=null,engineGain=null,engineTone=null,engineHarmonic=null,noiseBuffer=null,lastStepAt=0,disposed=false;
  const supportsAudio=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
  const ensure=()=>{
    if(context||disposed||!supportsAudio)return;
    try{
      const Context=window.AudioContext||window.webkitAudioContext;
      context=new Context();
      master=context.createGain();master.gain.value=.72;master.connect(context.destination);
      const length=Math.max(1,Math.floor(context.sampleRate*.45));
      noiseBuffer=context.createBuffer(1,length,context.sampleRate);
      const samples=noiseBuffer.getChannelData(0);
      for(let i=0;i<length;i++)samples[i]=(Math.random()*2-1)*(.7+Math.random()*.3);
      const traffic=context.createBufferSource();traffic.buffer=noiseBuffer;traffic.loop=true;
      const trafficFilter=context.createBiquadFilter();trafficFilter.type='lowpass';trafficFilter.frequency.value=185;
      ambientGain=context.createGain();ambientGain.gain.value=.035;
      traffic.connect(trafficFilter);trafficFilter.connect(ambientGain);ambientGain.connect(master);traffic.start();
      engineTone=context.createOscillator();engineTone.type='sawtooth';engineTone.frequency.value=42;
      const engineFilter=context.createBiquadFilter();engineFilter.type='lowpass';engineFilter.frequency.value=240;
      engineHarmonic=context.createOscillator();engineHarmonic.type='triangle';engineHarmonic.frequency.value=84;
      const harmonicGain=context.createGain();harmonicGain.gain.value=.28;
      engineGain=context.createGain();engineGain.gain.value=0;
      engineTone.connect(engineFilter);engineHarmonic.connect(harmonicGain);harmonicGain.connect(engineFilter);
      engineFilter.connect(engineGain);engineGain.connect(master);engineTone.start();engineHarmonic.start();
    }catch(error){console.warn('[ArtyWorld audio] Web Audio unavailable:',error);context=null;}
  };
  const unlock=()=>{
    ensure();
    if(context&&context.state==='suspended')context.resume().catch(()=>{});
  };
  const onGesture=()=>unlock();
  if(typeof window!=='undefined'){
    window.addEventListener('pointerdown',onGesture,{passive:true});
    window.addEventListener('keydown',onGesture);
  }
  const footstep=(now,running)=>{
    if(!context||!noiseBuffer)return;
    const source=context.createBufferSource();source.buffer=noiseBuffer;
    const filter=context.createBiquadFilter();filter.type='bandpass';filter.frequency.value=running?900:620;filter.Q.value=.72;
    const gain=context.createGain(),duration=running?0.105:0.085;
    gain.gain.setValueAtTime(running?0.13:0.095,now);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    source.connect(filter);filter.connect(gain);gain.connect(master);source.start(now);source.stop(now+duration+.01);
  };
  const update=({moving=false,running=false,driving=false,speed=0}={})=>{
    if(!context||context.state!=='running')return;
    const now=context.currentTime,velocity=Math.abs(Number(speed)||0);
    if(ambientGain)ambientGain.gain.setTargetAtTime(.035,now,.6);
    if(engineGain&&engineTone&&engineHarmonic){
      engineTone.frequency.setTargetAtTime(42+Math.min(175,velocity*10),now,.12);
      engineHarmonic.frequency.setTargetAtTime(84+Math.min(350,velocity*20),now,.12);
      engineGain.gain.setTargetAtTime(driving?0.035+Math.min(.11,velocity*.004):0,now,.2);
    }
    const interval=running?0.31:0.48;
    if(moving&&!driving&&now-lastStepAt>interval){lastStepAt=now;footstep(now,running);}
  };
  const dispose=()=>{
    disposed=true;
    if(typeof window!=='undefined'){window.removeEventListener('pointerdown',onGesture);window.removeEventListener('keydown',onGesture);}
    if(context){try{context.close();}catch{}}
    context=null;
  };
  return {unlock,update,dispose};
}
