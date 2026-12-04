import { html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { LightElement } from "../ui";
import { gameHeader, pick, saveGame } from "./arcade-core";
import { callEndpoint, wakeSignaler } from "../call/endpoint";

type Ball={x:number;y:number;vx:number;vy:number};
type Brick={x:number;y:number;alive:boolean};
type BreakoutPower="wide"|"slow"|"life";
type FallingPower={x:number;y:number;kind:BreakoutPower};
const BG="#101113",FG="#ededed",MUTED="#828589";
const clamp=(n:number,low:number,high:number)=>Math.max(low,Math.min(high,n));

@customElement("arcade-breakout")
export class ArcadeBreakout extends LightElement {
  @state() private score=0;
  @state() private lives=3;
  @state() private level=1;
  @state() private combo=0;
  @state() private effectText="";
  @state() private status:"ready"|"playing"|"paused"|"over"|"won"="ready";
  private canvas:HTMLCanvasElement|null=null;
  private frameId=0;
  private last=0;
  private left=false;
  private right=false;
  private paddle=300;
  private paddleWidth=108;
  private wideUntil=0;
  private slowUntil=0;
  private effectUntil=0;
  private lastBrickAt=0;
  private bricksDestroyed=0;
  private powerups:FallingPower[]=[];
  private ball:Ball={x:350,y:390,vx:3.4,vy:-4};
  private bricks:Brick[]=[];
  private readonly W=700;
  private readonly H=450;
  protected firstUpdated(){this.canvas=this.querySelector("canvas");this.setup();this.paint();}
  connectedCallback(){super.connectedCallback();window.addEventListener("keydown",this.onKeyDown);window.addEventListener("keyup",this.onKeyUp);}
  disconnectedCallback(){cancelAnimationFrame(this.frameId);window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);super.disconnectedCallback();}
  private setup(){
    this.paddleWidth=108;this.paddle=350-this.paddleWidth/2;this.ball={x:350,y:380,vx:3.25+this.level*.3,vy:-(3.6+this.level*.3)};
    this.powerups=[];
    this.bricks=Array.from({length:50},(_,i)=>{
      const column=i%10,row=Math.floor(i/10);
      const alive=this.level===1||this.level===2?(this.level===1||(column+row)%2===0):Math.abs(column-4.5)+Math.abs(row-2)<5;
      return {x:20+column*67,y:50+row*33,alive};
    });
  }
  private reset(){cancelAnimationFrame(this.frameId);this.score=0;this.lives=3;this.level=1;this.combo=0;this.effectText="";this.lastBrickAt=0;this.bricksDestroyed=0;this.wideUntil=0;this.slowUntil=0;this.status="ready";this.setup();this.paint();}
  private start(){if(this.status==="paused"){this.status="playing";this.last=0;this.frameId=requestAnimationFrame(this.tick);return;}if(this.status==="over"||this.status==="won")this.reset();this.status="playing";this.last=0;this.frameId=requestAnimationFrame(this.tick);}
  private pause(){if(this.status==="playing"){this.status="paused";cancelAnimationFrame(this.frameId);this.paint();}}
  private onKeyDown=(e:KeyboardEvent)=>{if((e.target as HTMLElement)?.closest("input,textarea,select"))return;if(["ArrowLeft","ArrowRight","a","d"].includes(e.key)){e.preventDefault();if(e.key==="ArrowLeft"||e.key==="a")this.left=true;else this.right=true;}if(e.code==="Space"){e.preventDefault();this.status==="playing"?this.pause():this.start();}};
  private onKeyUp=(e:KeyboardEvent)=>{if(e.key==="ArrowLeft"||e.key==="a")this.left=false;if(e.key==="ArrowRight"||e.key==="d")this.right=false;};
  private pointer(e:PointerEvent){const rect=(e.currentTarget as HTMLCanvasElement).getBoundingClientRect();this.paddle=clamp((e.clientX-rect.left)*this.W/rect.width-this.paddleWidth/2,0,this.W-this.paddleWidth);if(this.status!=="playing")this.paint();}
  private tick=(time:number)=>{
    if(this.status!=="playing")return;
    const delta=this.last?clamp((time-this.last)/16.67,.3,2):1;this.last=time;
    if(time>=this.wideUntil)this.paddleWidth=108;
    if(time>=this.effectUntil)this.effectText="";
    if(this.left)this.paddle-=7*delta;if(this.right)this.paddle+=7*delta;this.paddle=clamp(this.paddle,0,this.W-this.paddleWidth);
    const ballStep=delta*(time<this.slowUntil ? .72 : 1);
    this.ball.x+=this.ball.vx*ballStep;this.ball.y+=this.ball.vy*ballStep;
    const b=this.ball;
    if(b.x<=8||b.x>=this.W-8){b.vx*=-1;b.x=clamp(b.x,8,this.W-8);}
    if(b.y<=8){b.vy=Math.abs(b.vy);b.y=8;}
    const paddleY=420;
    if(b.vy>0&&b.y>=paddleY-6&&b.y<=paddleY+13&&b.x>=this.paddle-7&&b.x<=this.paddle+this.paddleWidth+7){
      b.y=paddleY-6;b.vy=-Math.abs(b.vy);b.vx=clamp((b.x-(this.paddle+this.paddleWidth/2))/12,-6.6,6.6);
    }
    for(const brick of this.bricks)if(brick.alive&&b.x+7>=brick.x&&b.x-7<=brick.x+62&&b.y+7>=brick.y&&b.y-7<=brick.y+25){
      brick.alive=false;b.vy*=-1;
      this.combo=time-this.lastBrickAt<1500?this.combo+1:1;this.lastBrickAt=time;
      this.score+=10*Math.min(this.combo,5);this.bricksDestroyed++;
      if(this.bricksDestroyed%8===0){
        const kinds:BreakoutPower[]=["wide","slow","life"];
        this.powerups.push({x:brick.x+31,y:brick.y+12,kind:kinds[(this.bricksDestroyed/8-1)%kinds.length]});
      }
      break;
    }
    this.powerups=this.powerups.map(power=>({...power,y:power.y+2.2*delta})).filter(power=>{
      if(power.y>=paddleY-8&&power.y<=paddleY+18&&power.x>=this.paddle-8&&power.x<=this.paddle+this.paddleWidth+8){
        if(power.kind==="wide"){this.paddleWidth=158;this.wideUntil=time+8000;this.effectText="Plataforma ampliada";}
        else if(power.kind==="slow"){this.slowUntil=time+7000;this.effectText="Bola desacelerada";}
        else this.lives=Math.min(5,this.lives+1);
        this.effectUntil=time+3000;
        return false;
      }
      return power.y<this.H+12;
    });
    if(b.y>this.H+10){this.lives--;this.combo=0;if(this.lives<=0){this.status="over";saveGame("breakout",this.score);this.paint();return;}this.ball={x:this.paddle+this.paddleWidth/2,y:380,vx:3.3+this.level*.3,vy:-(3.5+this.level*.3)};}
    if(this.bricks.every(br=>!br.alive)){
      if(this.level>=3){this.status="won";saveGame("breakout",this.score);this.paint();return;}
      this.level++;this.setup();
    }
    this.paint();this.frameId=requestAnimationFrame(this.tick);
  };
  private paint(){
    const ctx=this.canvas?.getContext("2d");if(!ctx)return;
    ctx.fillStyle=BG;ctx.fillRect(0,0,this.W,this.H);
    for(const brick of this.bricks)if(brick.alive){ctx.fillStyle=["#d7d7d7","#c2c2c2","#a6a6a6","#898989","#666666"][Math.floor((brick.y-50)/33)];ctx.fillRect(brick.x,brick.y,62,25);}
    for(const power of this.powerups){ctx.fillStyle=power.kind==="life"?"#f0c75b":power.kind==="wide"?"#67d5a0":"#77bce9";ctx.beginPath();ctx.arc(power.x,power.y,10,0,Math.PI*2);ctx.fill();ctx.fillStyle="#101113";ctx.textAlign="center";ctx.font="700 11px sans-serif";ctx.fillText(power.kind==="life"?"+":power.kind==="wide"?"↔":"↓",power.x,power.y+4);}
    ctx.fillStyle=FG;ctx.fillRect(this.paddle,420,this.paddleWidth,10);
    ctx.beginPath();ctx.fillStyle="#f6f6f6";ctx.arc(this.ball.x,this.ball.y,7,0,Math.PI*2);ctx.fill();
    if(this.status!=="playing"){ctx.fillStyle="rgba(12,13,15,.67)";ctx.fillRect(0,0,this.W,this.H);ctx.fillStyle=FG;ctx.textAlign="center";ctx.font="600 30px sans-serif";ctx.fillText(this.status==="ready"?"Breakout":this.status==="paused"?"Pausado":this.status==="won"?"Você venceu!":"Fim de jogo",350,225);ctx.textAlign="left";}
  }
  render(){return html`<section class="arcade-game">${gameHeader("breakout","Quebre formações, mantenha sequências e capture bônus para avançar pelas fases.")}
    <div class="arcade-toolbar"><span>Pontos: <strong>${this.score}</strong></span><span>Vidas: <strong>${this.lives}</strong></span><span>Fase: <strong>${this.level}/3</strong></span><span>Sequência: <strong>${this.combo}×</strong></span>${this.effectText?html`<span class="arcade-effect" role="status">${this.effectText}</span>`:""}<button @click=${()=>this.status==="playing"?this.pause():this.start()}>${this.status==="playing"?"Pausar":this.status==="paused"?"Continuar":"Jogar"}</button><button @click=${()=>this.reset()}>Reiniciar</button></div>
    <div class="arcade-canvas-wrap"><canvas width="700" height="450" @pointermove=${(e:PointerEvent)=>this.pointer(e)} @pointerdown=${(e:PointerEvent)=>this.pointer(e)} aria-label="Jogo Breakout: mova a plataforma com o mouse, toque ou setas"></canvas></div>
    <div class="arcade-mobile-pad"><button @pointerdown=${()=>this.left=true} @pointerup=${()=>this.left=false} @pointerleave=${()=>this.left=false}>←</button><button @pointerdown=${()=>this.right=true} @pointerup=${()=>this.right=false} @pointerleave=${()=>this.right=false}>→</button></div>
    <p class="arcade-status">As formações mudam a cada fase. Capture os bônus: plataforma maior, bola lenta ou vida extra. Sequências de acertos valem mais pontos. Controle com mouse, toque, setas ou A/D; Espaço pausa.</p>
  </section>`;}
}

@customElement("arcade-pong")
export class ArcadePong extends LightElement {
  @state() private player=0;
  @state() private cpu=0;
  @state() private status:"ready"|"playing"|"paused"|"over"="ready";
  @state() private mode:"ai"|"host"|"guest"="ai";
  @state() private connection:"idle"|"connecting"|"waiting"|"ready"|"error"="idle";
  @state() private room="";
  @state() private notice="";
  private canvas:HTMLCanvasElement|null=null;
  private frameId=0;
  private last=0;
  private up=false;
  private down=false;
  private y=175;
  private aiY=175;
  private ball:Ball={x:350,y:210,vx:-5,vy:2.5};
  private readonly W=700;
  private readonly H=420;
  private socket:WebSocket|null=null;
  private connectAbort:AbortController|null=null;
  private heartbeat:number|undefined;
  private stateTimer:number|undefined;
  private lastInputAt=0;
  protected firstUpdated(){
    this.canvas=this.querySelector("canvas");this.paint();
    const match=location.hash.match(/^#\/games\/pong\/([A-Za-z0-9_-]{12})$/);
    if(match){this.mode="guest";this.room=match[1];void this.connect("guest",this.room);}
  }
  connectedCallback(){super.connectedCallback();window.addEventListener("keydown",this.onKeyDown);window.addEventListener("keyup",this.onKeyUp);}
  disconnectedCallback(){cancelAnimationFrame(this.frameId);window.removeEventListener("keydown",this.onKeyDown);window.removeEventListener("keyup",this.onKeyUp);this.closeNetwork();super.disconnectedCallback();}
  private serve(toRight:boolean){this.ball={x:350,y:210,vx:(toRight?1:-1)*5,vy:(Math.random()-.5)*5};this.y=175;this.aiY=175;}
  private reset(){
    cancelAnimationFrame(this.frameId);this.player=0;this.cpu=0;this.status="ready";this.serve(false);
    if(this.mode==="host"&&this.socket?.readyState===WebSocket.OPEN)this.sendState();
    this.paint();
  }
  private start(){
    if(this.status==="over")this.reset();
    if(this.status==="playing")return;
    if(this.mode==="host"&&this.connection!=="ready"){this.notice="Aguarde alguém entrar pelo convite.";return;}
    this.status="playing";this.last=0;
    if(this.mode==="host")this.send({type:"start"});
    if(this.mode!=="guest")this.frameId=requestAnimationFrame(this.tick);
    this.paint();
  }
  private pause(){if(this.status==="playing"){this.status="paused";cancelAnimationFrame(this.frameId);if(this.mode==="host")this.sendState();this.paint();}}
  private async connect(mode:"host"|"guest",room=""){
    this.closeNetwork();this.mode=mode;this.connection="connecting";this.notice="Preparando a sala…";
    const abort=new AbortController();this.connectAbort=abort;
    try{
      const endpoint=callEndpoint();endpoint.pathname="/games/pong/ws";
      await wakeSignaler(endpoint,abort.signal);
      if(abort.signal.aborted)return;
      const socket=new WebSocket(endpoint);this.socket=socket;
      socket.addEventListener("open",()=>{
        if(this.socket!==socket)return;
        socket.send(JSON.stringify(mode==="host"?{type:"create"}:{type:"join",room}));
        this.heartbeat=window.setInterval(()=>{if(socket.readyState===WebSocket.OPEN)socket.send('{"type":"ping"}');},30000);
      });
      socket.addEventListener("message",event=>this.onNetworkMessage(socket,event));
      socket.addEventListener("error",()=>{if(this.socket===socket){this.connection="error";this.notice="Não foi possível conectar à sala. Tente novamente.";}});
      socket.addEventListener("close",()=>{
        if(this.socket!==socket)return;
        this.socket=null;clearInterval(this.heartbeat);clearInterval(this.stateTimer);
        if(this.connection!=="error"){this.connection="error";this.notice="A conexão com a sala foi encerrada.";}
        this.status="paused";
        cancelAnimationFrame(this.frameId);this.paint();
      });
    }catch(error){
      if(abort.signal.aborted)return;
      this.connection="error";this.notice=error instanceof Error?error.message:"Não foi possível conectar à sala.";this.paint();
    }
  }
  private closeNetwork(){
    this.connectAbort?.abort();this.connectAbort=null;clearInterval(this.heartbeat);clearInterval(this.stateTimer);
    const socket=this.socket;this.socket=null;
    if(socket&&socket.readyState< WebSocket.CLOSING)socket.close(1000,"leave");
  }
  private send(message:Record<string,unknown>){if(this.socket?.readyState===WebSocket.OPEN)this.socket.send(JSON.stringify(message));}
  private sendState(){
    if(this.mode!=="host")return;
    this.send({type:"state",state:{ballX:clamp(this.ball.x,0,this.W),ballY:clamp(this.ball.y,0,this.H),leftY:this.y,rightY:this.aiY,leftScore:this.player,rightScore:this.cpu,status:this.status}});
  }
  private onNetworkMessage(socket:WebSocket,event:MessageEvent){
    if(this.socket!==socket)return;
    let message:Record<string,any>;
    try{message=JSON.parse(String(event.data));}catch{return;}
    if(message.type==="created"&&typeof message.room==="string"){
      this.room=message.room;this.connection="waiting";this.notice="Sala pronta. Copie o convite e espere seu amigo entrar.";
      clearInterval(this.stateTimer);this.stateTimer=window.setInterval(()=>this.sendState(),50);this.sendState();
    }else if(message.type==="joined"){
      this.connection="ready";this.notice="Conectado. Aguarde o anfitrião iniciar a partida.";
    }else if(message.type==="opponent_joined"&&this.mode==="host"){
      this.connection="ready";this.notice="Seu amigo entrou. Comecem quando estiverem prontos.";this.sendState();
    }else if(message.type==="opponent_left"&&this.mode==="host"){
      this.connection="waiting";this.status="paused";cancelAnimationFrame(this.frameId);this.notice="Seu amigo saiu. O mesmo convite continua disponível.";this.sendState();this.paint();
    }else if(message.type==="start"&&this.mode==="guest"){
      this.status="playing";this.last=0;this.frameId=requestAnimationFrame(this.tick);this.notice="Partida em andamento.";this.paint();
    }else if(message.type==="paddle"&&this.mode==="host"&&Number.isFinite(message.y)){
      this.aiY=clamp(message.y,0,this.H-70);
    }else if(message.type==="state"&&this.mode==="guest"&&message.state){
      const s=message.state,wasPlaying=this.status==="playing";this.ball={x:s.ballX,y:s.ballY,vx:0,vy:0};this.y=s.leftY;this.aiY=s.rightY;
      this.player=s.leftScore;this.cpu=s.rightScore;this.status=s.status;
      if(this.status==="playing"){
        if(!wasPlaying){this.last=0;this.frameId=requestAnimationFrame(this.tick);}
      }else cancelAnimationFrame(this.frameId);
      this.paint();
    }else if(message.type==="room_closed"){
      this.connection="error";this.status="paused";this.notice="O anfitrião encerrou a sala.";this.closeNetwork();this.paint();
    }else if(message.type==="error"){
      const copy:Record<string,string>={room_unavailable:"Este convite expirou ou não existe mais.",room_full:"Esta sala já está ocupada.",invalid_room:"O link de convite é inválido.",capacity:"O serviço está temporariamente cheio."};
      this.connection="error";this.notice=copy[message.code]||"Não foi possível entrar nesta sala.";this.closeNetwork();this.paint();
    }
  }
  private async copyInvite(){
    if(!this.room)return;
    const invite=`${location.origin}${location.pathname}#/games/pong/${this.room}`;
    try{await navigator.clipboard.writeText(invite);this.notice="Convite copiado. Envie o link para seu amigo.";}
    catch{this.notice=invite;}
  }
  private useAI(){this.closeNetwork();this.mode="ai";this.connection="idle";this.room="";this.notice="";this.reset();}
  private onGuestInput(){
    if(this.mode!=="guest"||this.socket?.readyState!==WebSocket.OPEN)return;
    const now=performance.now();if(now-this.lastInputAt<70)return;this.lastInputAt=now;this.send({type:"paddle",y:this.aiY});
  }
  private onKeyDown=(e:KeyboardEvent)=>{
    if((e.target as HTMLElement)?.closest("input,textarea,select"))return;
    if(["ArrowUp","ArrowDown","w","s"].includes(e.key)){e.preventDefault();if(e.key==="ArrowUp"||e.key==="w")this.up=true;else this.down=true;}
    if(e.code==="Space"&&this.mode!=="guest"&&!(e.target as HTMLElement)?.closest("button")){e.preventDefault();this.status==="playing"?this.pause():this.start();}
  };
  private onKeyUp=(e:KeyboardEvent)=>{if(e.key==="ArrowUp"||e.key==="w")this.up=false;if(e.key==="ArrowDown"||e.key==="s")this.down=false;};
  private pointer(e:PointerEvent){const rect=(e.currentTarget as HTMLCanvasElement).getBoundingClientRect(),position=clamp((e.clientY-rect.top)*this.H/rect.height-35,0,this.H-70);if(this.mode==="guest"){this.aiY=position;this.onGuestInput();}else this.y=position;}
  private tick=(time:number)=>{
    if(this.status!=="playing")return;
    const dt=this.last?clamp((time-this.last)/16.67,.3,2):1;this.last=time;
    if(this.mode==="guest"){
      if(this.up)this.aiY-=7*dt;if(this.down)this.aiY+=7*dt;this.aiY=clamp(this.aiY,0,this.H-70);this.onGuestInput();
      this.paint();this.frameId=requestAnimationFrame(this.tick);return;
    }
    if(this.up)this.y-=7*dt;if(this.down)this.y+=7*dt;this.y=clamp(this.y,0,this.H-70);
    if(this.mode==="ai"){this.aiY+=clamp(this.ball.y-(this.aiY+35),-4.3*dt,4.3*dt);this.aiY=clamp(this.aiY,0,this.H-70);}
    const b=this.ball;b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.y<8||b.y>this.H-8){b.vy*=-1;b.y=clamp(b.y,8,this.H-8);}
    if(b.vx<0&&b.x<=34&&b.x>=15&&b.y>=this.y-7&&b.y<=this.y+77){b.vx=Math.abs(b.vx)*1.035;b.vy=clamp((b.y-(this.y+35))/9,-6,6);}
    if(b.vx>0&&b.x>=666&&b.x<=687&&b.y>=this.aiY-7&&b.y<=this.aiY+77){b.vx=-Math.abs(b.vx)*1.035;b.vy=clamp((b.y-(this.aiY+35))/9,-6,6);}
    if(b.x<0||b.x>this.W){
      if(b.x<0)this.cpu++;else this.player++;
      if(this.player>=7||this.cpu>=7){this.status="over";if(this.mode==="ai")saveGame("pong",this.player>this.cpu?1:0);this.sendState();this.paint();return;}
      this.serve(b.x>this.W);
    }
    this.paint();this.frameId=requestAnimationFrame(this.tick);
  };
  private paint(){
    const ctx=this.canvas?.getContext("2d");if(!ctx)return;
    ctx.fillStyle=BG;ctx.fillRect(0,0,this.W,this.H);ctx.strokeStyle="#3e4044";ctx.setLineDash([9,12]);ctx.beginPath();ctx.moveTo(350,0);ctx.lineTo(350,this.H);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle=FG;ctx.fillRect(22,this.y,12,70);ctx.fillRect(666,this.aiY,12,70);
    ctx.fillRect(this.ball.x-7,this.ball.y-7,14,14);
    if(this.status!=="playing"){
      const left=this.mode==="guest"?"Anfitrião":"Você",right=this.mode==="guest"?"Você":this.mode==="host"?"Convidado":"A máquina";
      const message=this.status==="ready"?"Pong":this.status==="paused"?"Pausado":this.player===this.cpu?"Empate":`${this.player>this.cpu?left:right} venceu!`;
      ctx.fillStyle="rgba(12,13,15,.60)";ctx.fillRect(0,0,this.W,this.H);ctx.fillStyle=FG;ctx.textAlign="center";ctx.font="600 30px sans-serif";ctx.fillText(message,350,205);ctx.textAlign="left";
    }
  }
  render(){const guest=this.mode==="guest",opponent=guest?"Anfitrião":this.mode==="host"?"Convidado":"Computador";return html`<section class="arcade-game arcade-pong">${gameHeader("pong","Escolha uma partida solo ou convide alguém para jogar com você.")}
    <div class="pong-modebar" role="group" aria-label="Modo de jogo"><button type="button" aria-pressed=${this.mode==="ai"} @click=${()=>this.useAI()}>Solo</button><button type="button" aria-pressed=${this.mode!=="ai"} @click=${()=>{if(this.mode==="ai")void this.connect("host");}}>Jogar com amigo</button></div>
    ${this.mode!=="ai"?html`<div class="pong-lobby" role="status"><div><span class="games-kicker">${this.mode==="guest"?"CONVITE":"PARTIDA ONLINE"}</span><strong>${this.connection==="connecting"?"Conectando…":this.connection==="waiting"?"Aguardando seu amigo":this.connection==="ready"?"Os dois jogadores estão prontos":this.connection==="error"?"Sala indisponível":"Preparando sala"}</strong><p>${this.notice}</p></div>
      ${this.mode==="host"&&this.room?html`<div class="pong-invite-actions"><button type="button" @click=${()=>void this.copyInvite()}>Copiar convite</button><code>${this.room}</code></div>`:""}
      ${this.connection==="error"&&this.mode==="guest"?html`<a class="pong-return" href="#/games/pong">Voltar ao Pong</a>`:""}</div>`:""}
    <div class="arcade-toolbar"><span>Você: <strong>${guest?this.cpu:this.player}</strong></span><span>${opponent}: <strong>${guest?this.player:this.cpu}</strong></span>${!guest?html`<button ?disabled=${this.mode==="host"&&this.connection!=="ready"} @click=${()=>this.status==="playing"?this.pause():this.start()}>${this.status==="playing"?"Pausar":this.status==="paused"?"Continuar":"Jogar"}</button><button @click=${()=>this.reset()}>Reiniciar</button>`:""}</div>
    <div class="arcade-canvas-wrap"><canvas width="700" height="420" @pointermove=${(e:PointerEvent)=>this.pointer(e)} @pointerdown=${(e:PointerEvent)=>this.pointer(e)} aria-label=${`Jogo Pong ${this.mode==="ai"?"contra computador":guest?"como convidado":"como anfitrião"}`}></canvas></div>
    <div class="arcade-mobile-pad"><button aria-label="Mover plataforma para cima" @pointerdown=${()=>this.up=true} @pointerup=${()=>this.up=false} @pointerleave=${()=>this.up=false}>↑</button><button aria-label="Mover plataforma para baixo" @pointerdown=${()=>this.down=true} @pointerup=${()=>this.down=false} @pointerleave=${()=>this.down=false}>↓</button></div>
    <p class="arcade-status">${this.mode==="ai"?"Mova a plataforma com W/S, setas, mouse ou toque. A máquina deixa espaço para você reagir.":guest?"Você controla a plataforma da direita. Use W/S, setas, mouse ou toque.":"Você controla a plataforma da esquerda. Compartilhe o convite para alguém entrar pela direita."} Vence quem fizer sete pontos.</p>
  </section>`;}
}

const TEXTS_PT=[
  "Aprender a programar exige consistência e prática. Pequenas melhorias realizadas todos os dias criam resultados duradouros. O importante é continuar estudando e construir projetos que resolvam problemas reais.",
  "A tecnologia conecta pessoas e transforma ideias em ferramentas úteis. A velocidade não é tudo: escrever com atenção, clareza e precisão faz diferença em qualquer atividade profissional.",
  "O mercado financeiro acompanha mudanças na economia. Investidores analisam riscos, custos e oportunidades antes de decidir. Informação confiável e planejamento ajudam a tomar decisões conscientes.",
  "Em uma boa rotina de estudos, cada sessão tem um objetivo. Exercícios frequentes fortalecem a memória, a leitura melhora o vocabulário e a revisão ajuda a consolidar o conhecimento."
];
const TEXTS_EN=[
  "Learning to code takes patience and regular practice. Small improvements made every day build lasting results. The important thing is to keep learning and create projects that solve real problems.",
  "Technology connects people and turns ideas into useful tools. Speed is not everything: writing with care, clarity, and accuracy makes a difference in any professional task.",
  "Good decisions begin with clear information. People compare risks, costs, and opportunities before they act. Careful planning makes it easier to reach a goal with confidence.",
  "A strong study routine gives every session a purpose. Frequent practice builds memory, reading grows vocabulary, and review helps new skills stay with you."
];
@customElement("arcade-typing")
export class ArcadeTyping extends LightElement {
  @state() private language:"pt"|"en"="pt";
  @state() private duration=60;
  @state() private remaining=60;
  @state() private text=TEXTS_PT[0];
  @state() private typed="";
  @state() private status:"ready"|"playing"|"over"="ready";
  @state() private wpm=0;
  @state() private accuracy=100;
  private interval:ReturnType<typeof setInterval>|undefined;
  private started=0;
  private get textBank(){return this.language==="en"?TEXTS_EN:TEXTS_PT;}
  connectedCallback(){super.connectedCallback();this.reset();}
  disconnectedCallback(){clearInterval(this.interval);super.disconnectedCallback();}
  private reset(){clearInterval(this.interval);this.text=pick(this.textBank.filter(t=>t!==this.text));this.typed="";this.remaining=this.duration;this.wpm=0;this.accuracy=100;this.status="ready";this.started=0;}
  private changeLanguage(language:"pt"|"en"){this.language=language;this.reset();}
  private onInput(e:Event){
    if(this.status==="over")return;
    const value=(e.target as HTMLTextAreaElement).value.slice(0,this.text.length);
    if(this.status==="ready"){
      this.status="playing";this.started=performance.now();
      this.interval=setInterval(()=>this.updateMetrics(),100);
    }
    this.typed=value;this.updateMetrics();
    if(this.typed.length===this.text.length)this.finish();
  }
  private updateMetrics(){
    if(this.status!=="playing")return;
    const elapsed=Math.min(this.duration,(performance.now()-this.started)/1000);
    const correct=[...this.typed].filter((c,i)=>c===this.text[i]).length;
    this.accuracy=this.typed.length?Math.round(correct/this.typed.length*100):100;
    this.wpm=elapsed>0?Math.round(correct/5/(elapsed/60)):0;
    this.remaining=Math.max(0,Math.ceil(this.duration-elapsed));
    if(elapsed>=this.duration)this.finish();
  }
  private finish(){if(this.status==="over")return;clearInterval(this.interval);this.status="over";saveGame("digitacao",this.wpm);}
  render(){return html`<section class="arcade-game">${gameHeader("digitacao","Digite com precisão e acompanhe sua velocidade em palavras por minuto.")}
    <div class="arcade-toolbar"><label>Idioma <select .value=${this.language} @change=${(e:Event)=>this.changeLanguage((e.target as HTMLSelectElement).value as "pt"|"en")}><option value="pt">Português</option><option value="en">English</option></select></label><label>Duração <select .value=${String(this.duration)} @change=${(e:Event)=>{this.duration=Number((e.target as HTMLSelectElement).value);this.reset();}}><option value="30">30 segundos</option><option value="60">60 segundos</option></select></label><span>Tempo: <strong>${this.remaining}s</strong></span><span>WPM: <strong>${this.wpm}</strong></span><span>Precisão: <strong>${this.accuracy}%</strong></span><button @click=${()=>this.reset()}>Novo teste</button></div>
    <div class="arcade-typing"><div class="arcade-typing-text" aria-label="Texto a digitar">${[...this.text].map((ch,i)=>html`<span class=${i>=this.typed.length?"untyped":this.typed[i]===ch?"typed-correct":"typed-wrong"}>${ch}</span>`)}</div>
    <textarea rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="Comece a digitar aqui para iniciar o cronômetro..." .value=${this.typed} @input=${(e:Event)=>this.onInput(e)} ?disabled=${this.status==="over"} aria-label="Digite o texto apresentado"></textarea>
    <p class="arcade-status" role="status">${this.status==="over"?`Fim! ${this.wpm} WPM com ${this.accuracy}% de precisão.`:"O tempo começa no primeiro caractere."}</p></div>
  </section>`;}
}

@customElement("arcade-reflex")
export class ArcadeReflex extends LightElement {
  @state() private status:"idle"|"waiting"|"ready"|"early"|"done"="idle";
  @state() private ms=0;
  @state() private best=0;
  private timeout:ReturnType<typeof setTimeout>|undefined;
  private startTime=0;
  connectedCallback(){super.connectedCallback();try{this.best=Number(localStorage.getItem("2t.games.reflex.best")||0)||0;}catch{/* storage optional */}}
  disconnectedCallback(){clearTimeout(this.timeout);super.disconnectedCallback();}
  private action(){
    if(this.status==="waiting"){clearTimeout(this.timeout);this.status="early";return;}
    if(this.status==="ready"){
      this.ms=Math.round(performance.now()-this.startTime);
      this.status="done";
      if(this.best===0||this.ms<this.best){this.best=this.ms;try{localStorage.setItem("2t.games.reflex.best",String(this.best));}catch{/* storage optional */}}
      saveGame("reflexos",this.ms,true);return;
    }
    this.status="waiting";this.timeout=setTimeout(()=>{this.startTime=performance.now();this.status="ready";},1500+Math.random()*3000);
  }
  render(){return html`<section class="arcade-game">${gameHeader("reflexos","Espere o sinal e clique o mais rápido possível.")}
    <div class="arcade-toolbar"><span>Melhor resultado: <strong>${this.best?this.best+" ms":"—"}</strong></span><span>Último tempo: <strong>${this.ms?this.ms+" ms":"—"}</strong></span></div>
    <button class=${`arcade-reflex-area reflex-${this.status}`} @click=${()=>this.action()} aria-label="Área de teste de reflexos">
      <strong>${this.status==="idle"?"Clique para começar":this.status==="waiting"?"Aguarde...":this.status==="ready"?"CLIQUE AGORA!":this.status==="early"?"Muito cedo!":"Seu tempo: "+this.ms+" ms"}</strong>
      <span>${this.status==="ready"?"Reaja!":this.status==="waiting"?"Clique somente quando mudar a tela":this.status==="done"?"Clique para tentar novamente":this.status==="early"?"Clique para recomeçar":"O sinal aparece após um intervalo aleatório."}</span>
    </button>
    <p class="arcade-status">O cronômetro só começa quando o sinal aparece. Tocar antes reinicia a tentativa.</p>
  </section>`;}
}
