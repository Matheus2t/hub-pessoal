import {html,type PropertyValues} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import {LightElement} from '../ui';
import {LearnSpeech} from './speech';
import {learnAzureAudio} from './azure-tts';
import {registerLearnAudioPlayer,stopOtherLearnAudioPlayers} from './audio-playback';
import type {Language} from './model';

@customElement('learn-audio')
export class LearnAudio extends LightElement {
  @property() text='';
  @property() language:Language='en';
  @state() private paused=false;
  @state() private rate=1;
  @state() private volume=1;
  @state() private error='';
  @state() private fallbackReason='';
  @state() private preparing=false;
  @state() private playing=false;
  @state() private provider:'azure'|'browser'='azure';

  private speech=new LearnSpeech();
  private generation=0;
  private audioContext?:AudioContext;
  private audioSource?:AudioBufferSourceNode;
  private gainNode?:GainNode;
  private completeGeneratedPlayback?:()=>void;
  private azureRequest?:AbortController;
  private releaseAudioPlayer?:()=>void;

  connectedCallback(){
    super.connectedCallback();
    this.releaseAudioPlayer=registerLearnAudioPlayer(this.stopPlayback);
  }

  disconnectedCallback(){
    this.releaseAudioPlayer?.();this.releaseAudioPlayer=undefined;
    this.stop();
    void this.audioContext?.close().catch(()=>{});
    this.audioContext=undefined;
    super.disconnectedCallback();
  }

  protected updated(changes:PropertyValues){
    if(changes.has('language')||changes.has('text')){
      this.stop();
      this.error='';
      this.fallbackReason='';
      this.provider='azure';
    }
  }

  private stop(){
    this.generation++;
    this.azureRequest?.abort();
    this.azureRequest=undefined;
    this.speech.stop();
    this.clearGeneratedPlayback();
    void this.audioContext?.suspend().catch(()=>{});
    this.preparing=false;
    this.playing=false;
    this.paused=false;
  }

  private clearGeneratedPlayback(){
    const source=this.audioSource,gain=this.gainNode,finish=this.completeGeneratedPlayback;
    this.audioSource=undefined;this.gainNode=undefined;this.completeGeneratedPlayback=undefined;
    if(source){source.onended=null;try{source.stop()}catch{}try{source.disconnect()}catch{}}
    try{gain?.disconnect()}catch{}
    finish?.();
  }

  private stopPlayback=()=>this.stop();

  private async ensureAudioContext():Promise<AudioContext>{
    if(!globalThis.AudioContext)throw Error('Este navegador não disponibiliza o reprodutor de áudio necessário.');
    this.audioContext??=new AudioContext();
    if(this.audioContext.state==='suspended')await this.audioContext.resume();
    return this.audioContext;
  }

  private async playGenerated(blob:Blob,token:number){
    const context=this.audioContext;
    if(!context)throw Error('O reprodutor de áudio não está disponível.');
    const encoded=await blob.arrayBuffer();
    const buffer=await context.decodeAudioData(encoded.slice(0));
    if(token!==this.generation||!this.isConnected)return;

    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=buffer;source.playbackRate.value=this.rate;gain.gain.value=this.volume;
    source.connect(gain);gain.connect(context.destination);
    this.audioSource=source;this.gainNode=gain;
    await new Promise<void>((resolve,reject)=>{
      let settled=false;
      const finish=(failure?:unknown)=>{
        if(settled)return;settled=true;
        if(this.audioSource===source){this.audioSource=undefined;this.gainNode=undefined;try{source.disconnect()}catch{}try{gain.disconnect()}catch{}}
        this.completeGeneratedPlayback=undefined;
        if(failure)reject(failure);else resolve();
      };
      this.completeGeneratedPlayback=()=>finish();
      source.onended=()=>finish();
      try{source.start()}catch(failure){finish(failure)}
    });
  }

  private async play(){
    const token=++this.generation;
    stopOtherLearnAudioPlayers(this.stopPlayback);
    this.error='';this.fallbackReason='';this.provider='azure';this.preparing=true;this.playing=true;
    this.azureRequest=new AbortController();
    try{
      await this.ensureAudioContext();
      const audio=await learnAzureAudio(this.text,this.language,this.azureRequest.signal);
      if(token!==this.generation||!this.isConnected)return;
      this.preparing=false;
      await this.playGenerated(audio,token);
      if(token===this.generation&&this.isConnected){
        this.dispatchEvent(new CustomEvent('heard',{bubbles:true,composed:true,detail:{source:'azure-tts',validated:false,assessmentEligible:false}}));
      }
    }catch(azureFailure){
      if(token!==this.generation||!this.isConnected)return;
      this.preparing=false;
      this.clearGeneratedPlayback();
      void this.audioContext?.suspend().catch(()=>{});
      this.provider='browser';
      this.fallbackReason=azureFailure instanceof Error?azureFailure.message:'serviço indisponível';
      try{
        await this.speech.play(this.text,this.language,this.rate,this.volume);
        if(token===this.generation&&this.isConnected){
          this.dispatchEvent(new CustomEvent('heard',{bubbles:true,composed:true,detail:{source:'browser-speech-synthesis',validated:false,assessmentEligible:false}}));
        }
      }catch{
        if(token===this.generation&&this.isConnected){
          this.error='Não foi possível reproduzir este áudio com Azure Speech nem com a voz do dispositivo.';
          this.dispatchEvent(new CustomEvent('playback-error',{bubbles:true,composed:true}));
        }
      }
    }finally{
      if(token===this.generation&&this.isConnected){
        this.azureRequest=undefined;this.playing=false;this.paused=false;
        void this.audioContext?.suspend().catch(()=>{});
      }
    }
  }

  private async togglePause(){
    if(!this.playing)return;
    try{
      if(this.paused){
        if(this.provider==='azure')await this.audioContext?.resume();else this.speech.resume();
        this.paused=false;
      }else{
        if(this.provider==='azure')await this.audioContext?.suspend();else this.speech.pause();
        this.paused=true;
      }
    }catch{
      this.error='Não foi possível controlar a reprodução neste navegador.';
    }
  }

  private changeRate(event:Event){
    this.rate=Number((event.target as HTMLSelectElement).value);
    if(this.audioSource)this.audioSource.playbackRate.value=this.rate;
  }

  private changeVolume(event:Event){
    this.volume=Number((event.target as HTMLInputElement).value)/100;
    this.speech.setVolume(this.volume);
    if(this.gainNode)this.gainNode.gain.value=this.volume;
  }

  render(){
    const voice=this.language==='en'?'Aria Dragon HD Latest':'Dariya';
    const status=this.error?'':this.preparing?'Preparando voz '+voice+'…':this.playing
      ?this.provider==='azure'?'Voz '+voice+' em reprodução · áudio sintético, não homologado para avaliação.':'Azure Speech indisponível; voz local do navegador em reprodução · material de prática.'
      :this.fallbackReason?'Azure Speech indisponível: '+this.fallbackReason+' · a voz do navegador é material de prática, não avaliado.'
      :'Voz '+voice+' para prática quando habilitada; áudio sintetizado não é material de avaliação.';
    return html`<div class="learn-audio" aria-label="Reprodução de áudio para prática">
      <div class="learn-audio__controls">
        <button class="button" aria-label="Ouvir / repetir" ?disabled=${!this.text.trim()||this.playing} @click=${()=>void this.play()}>${this.playing?'Reproduzindo…':'Ouvir / repetir'}</button>
        <button class="button" aria-label=${this.paused?'Continuar áudio':'Pausar áudio'} aria-pressed=${this.paused} ?disabled=${!this.playing} @click=${()=>void this.togglePause()}>${this.paused?'Continuar':'Pausar'}</button>
        <button class="button" aria-label="Parar áudio" ?disabled=${!this.playing} @click=${()=>this.stop()}>Parar</button>
      </div>
      <label class="learn-audio__setting">Velocidade
        <select aria-label="Velocidade" .value=${String(this.rate)} @change=${(event:Event)=>this.changeRate(event)}>
          <option value="1">1x</option><option value="0.75">0,75x</option><option value="0.5">0,5x</option>
        </select>
      </label>
      <label class="learn-audio__volume">Volume
        <input type="range" min="0" max="100" step="5" aria-label="Volume da voz sintetizada" .value=${String(Math.round(this.volume*100))} @input=${(event:Event)=>this.changeVolume(event)} />
        <output aria-live="off">${Math.round(this.volume*100)}%</output>
      </label>
      ${this.error?html`<p class="learn-audio__status" role="alert">${this.error}</p>`:html`<p class="learn-audio__status" role="status" aria-live="polite">${status}</p>`}
    </div>`;
  }
}
