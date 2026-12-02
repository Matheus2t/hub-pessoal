import { html } from "lit";
import { customElement, state } from "lit/decorators.js";
import { LightElement } from "../ui";
import { gameHeader, saveGame } from "./arcade-core";

type DropResult={board:number[];score:number;changed:boolean;merged:number[]};
type Snapshot={board:number[];score:number;moves:number;won:boolean;next:number;column:number};
const STORAGE="2t.games.2048-drop.session.v1",BEST="2t.games.2048.best";
const blank=()=>Array<number>(16).fill(0);
const nextPiece=()=>Math.random()<.9?2:4;

/** A selected column receives the falling tile; equal tiles merge on contact. */
export function drop2048(source:readonly number[],column:number,value:number):DropResult{
  const board=[...source],merged:number[]=[];
  if(!Number.isInteger(column)||column<0||column>3||!Number.isInteger(value)||value<2||board[column]!==0)
    return {board,score:0,changed:false,merged};
  let falling=value,score=0,row=0;
  while(row<4){
    const index=row*4+column,occupant=board[index];
    if(occupant===0){row++;continue;}
    if(occupant===falling){
      board[index]=0;
      falling*=2;
      score+=falling;
      merged.push(index);
      row++;
      continue;
    }
    const landing=row-1;
    if(landing<0)return {board:[...source],score:0,changed:false,merged:[]};
    board[landing*4+column]=falling;
    return {board,score,changed:true,merged};
  }
  board[12+column]=falling;
  return {board,score,changed:true,merged};
}

const canDrop=(board:readonly number[])=>board.slice(0,4).some(value=>value===0);
function readSession():Snapshot|null{
  try{
    const value=JSON.parse(localStorage.getItem(STORAGE)||"null") as Snapshot|null;
    if(value&&Array.isArray(value.board)&&value.board.length===16&&
      value.board.every(n=>Number.isInteger(n)&&n>=0&&(n===0||(n&(n-1))===0))&&
      Number.isFinite(value.score)&&Number.isFinite(value.moves)&&[2,4].includes(value.next)&&
      Number.isInteger(value.column)&&value.column>=0&&value.column<4)
      return {board:value.board,score:value.score,moves:value.moves,won:!!value.won,next:value.next,column:value.column};
  }catch{/* saved game is optional */}
  return null;
}

@customElement("arcade-2048")
export class Arcade2048 extends LightElement {
  @state() private board=blank();
  @state() private score=0;
  @state() private best=0;
  @state() private moves=0;
  @state() private selectedColumn=1;
  @state() private next=2;
  @state() private status:"playing"|"won"|"over"="playing";
  @state() private won=false;
  @state() private message="";
  @state() private merged:number[]=[];
  private previous:Snapshot|null=null;
  private messageTimer:ReturnType<typeof setTimeout>|undefined;

  connectedCallback(){
    super.connectedCallback();
    try{this.best=Number(localStorage.getItem(BEST))||0;}catch{/* optional */}
    const saved=readSession();
    if(saved){
      this.board=[...saved.board];this.score=saved.score;this.moves=saved.moves;
      this.won=saved.won;this.selectedColumn=saved.column;this.next=saved.next;
      this.status=canDrop(saved.board)?"playing":"over";
    }else this.restart();
    window.addEventListener("keydown",this.onKey);
  }
  disconnectedCallback(){clearTimeout(this.messageTimer);window.removeEventListener("keydown",this.onKey);super.disconnectedCallback();}
  private snapshot():Snapshot{return {board:[...this.board],score:this.score,moves:this.moves,won:this.won,next:this.next,column:this.selectedColumn};}
  private persist(){try{localStorage.setItem(STORAGE,JSON.stringify(this.snapshot()));}catch{/* optional */}}
  private restart(){
    clearTimeout(this.messageTimer);this.board=blank();this.score=0;this.moves=0;
    this.selectedColumn=1;this.next=nextPiece();this.won=false;this.status="playing";
    this.previous=null;this.merged=[];this.message="";this.persist();
  }
  private drop(column=this.selectedColumn){
    if(this.status!=="playing")return;
    const result=drop2048(this.board,column,this.next);
    if(!result.changed){
      this.message="Essa coluna está cheia. Escolha outra.";
      clearTimeout(this.messageTimer);this.messageTimer=setTimeout(()=>this.message="",1800);
      return;
    }
    this.previous=this.snapshot();
    this.selectedColumn=column;this.board=result.board;this.score+=result.score;
    this.moves++;this.merged=result.merged;this.next=nextPiece();this.message="";
    if(this.score>this.best){this.best=this.score;try{localStorage.setItem(BEST,String(this.best));}catch{/* optional */}}
    if(!this.won&&this.board.some(value=>value>=2048)){
      this.won=true;this.status="won";saveGame("2048",this.score);
    }else if(!canDrop(this.board)){
      this.status="over";saveGame("2048",this.score);
    }
    this.persist();
  }
  private undo(){
    if(!this.previous)return;
    const last=this.previous;this.previous=null;
    this.board=last.board;this.score=last.score;this.moves=last.moves;this.won=last.won;
    this.next=last.next;this.selectedColumn=last.column;this.status="playing";this.merged=[];this.message="";this.persist();
  }
  private resume(){this.status=canDrop(this.board)?"playing":"over";this.persist();}
  private onKey=(event:KeyboardEvent)=>{
    const target=event.target as HTMLElement|null;
    if(event.altKey||event.ctrlKey||event.metaKey||target?.closest("input,textarea,select,[contenteditable=true]")||
      ((event.code==="Space"||event.key==="Enter")&&target?.closest("button")))return;
    if(event.key==="ArrowLeft"||event.key==="a"||event.key==="A"){
      event.preventDefault();this.selectedColumn=(this.selectedColumn+3)%4;
    }else if(event.key==="ArrowRight"||event.key==="d"||event.key==="D"){
      event.preventDefault();this.selectedColumn=(this.selectedColumn+1)%4;
    }else if(event.key==="ArrowDown"||event.code==="Space"||event.key==="Enter"){
      event.preventDefault();this.drop();
    }
  };
  render(){
    const largest=Math.max(2,...this.board),progress=Math.round(Math.max(0,(Math.log2(largest)-1)/10*100));
    return html`<section class="arcade-game game-2048">
      ${gameHeader("2048","Escolha uma coluna, solte a peça e combine valores iguais até chegar a 2048.")}
      <div class="g2048-layout">
        <div class="g2048-main">
          <div class="g2048-scorebar"><div><span>PONTUAÇÃO</span><strong>${this.score.toLocaleString("pt-BR")}</strong></div><div><span>RECORDE</span><strong>${this.best.toLocaleString("pt-BR")}</strong></div><div><span>PEÇAS</span><strong>${this.moves}</strong></div></div>
          <div class="g2048-stage">
            <div class="g2048-drop-guides" aria-hidden="true">${[0,1,2,3].map(column=>html`<span class=${column===this.selectedColumn?"is-selected":""}>↓</span>`)}</div>
            <div class="arcade-2048 g2048-grid" role="grid" aria-label="Tabuleiro de 2048. Toque em uma casa para soltar a peça nessa coluna.">
              ${this.board.map((value,index)=>html`<button type="button" role="gridcell" class=${"tile tile-"+value+(index%4===this.selectedColumn?" is-selected-column":"")+(this.merged.includes(index)?" is-merged":"")} aria-label=${`${value||"Vazio"}, coluna ${index%4+1}. Soltar peça nesta coluna.`} @click=${()=>this.drop(index%4)}>${value||""}</button>`)}
            </div>
            <div class="g2048-column-actions" role="group" aria-label="Soltar peça em uma coluna">
              ${[0,1,2,3].map(column=>html`<button type="button" aria-label=${`Soltar ${this.next} na coluna ${column+1}`} aria-pressed=${column===this.selectedColumn} ?disabled=${this.status!=="playing"||this.board[column]!==0} @click=${()=>this.drop(column)}><span aria-hidden="true">${this.next}</span><small>${column+1}</small></button>`)}
            </div>
            ${this.status!=="playing"?html`<div class="g2048-overlay" role="status"><span class="games-kicker">${this.status==="won"?"META ALCANÇADA":"SEM ESPAÇO PARA PEÇAS"}</span><strong>${this.status==="won"?"Você chegou a 2048!":"Fim de jogo"}</strong><p>${this.status==="won"?"Continue combinando ou comece uma nova partida.":"Sua pontuação: "+this.score.toLocaleString("pt-BR")}</p><div class="g2048-overlay-actions">${this.status==="won"?html`<button @click=${()=>this.resume()}>Continuar</button>`:""}<button @click=${()=>this.restart()}>Nova partida</button></div></div>`:""}
          </div>
          <div class="g2048-progress-row"><span>${this.won?"2048 alcançado":"Maior peça: "+largest}</span><div class="g2048-progress" aria-label=${"Progresso: "+progress+"%"}><i style=${"width:"+progress+"%"}></i></div><span>2048</span></div>
          <p class="g2048-message" role="status" aria-live="polite">${this.message||"Escolha uma coluna no tabuleiro ou nos controles abaixo."}</p>
        </div>
        <aside class="g2048-side"><div><span class="games-kicker">PRÓXIMA PEÇA</span><div class="g2048-title"><span class=${"tile tile-"+this.next}>${this.next}</span></div><p>Toque em qualquer casa da coluna desejada. A peça cai e combina com valores iguais pelo caminho.</p>
          <div class="g2048-example"><span>2</span><b>↓</b><span>2</span><b>→</b><span>4</span></div></div>
          <div class="g2048-actions"><button class="g2048-new" @click=${()=>this.restart()}>Nova partida</button><button ?disabled=${!this.previous} @click=${()=>this.undo()}>Desfazer jogada</button></div>
          <div class="g2048-help"><span class="games-kicker">CONTROLES</span><p>Toque ou clique em uma coluna para soltar.</p><p>Setas esquerda/direita selecionam. Espaço ou ↓ solta a peça.</p><small>Partida salva automaticamente neste navegador.</small></div>
        </aside>
      </div>
    </section>`;
  }
}
