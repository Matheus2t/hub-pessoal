import {apiUrl} from '../config';
import {html,nothing} from 'lit';
import {customElement,state} from 'lit/decorators.js';
import {LightElement} from '../ui';

export interface LearnUser {id:number;username:string}

@customElement('learn-auth')
export class LearnAuth extends LightElement {
  @state() private mode:'login'|'register'='login';
  @state() private username='';
  @state() private password='';
  @state() private error='';
  @state() private busy=false;
  onSuccess?: (user:LearnUser)=>void;

  private async submit(event:Event){
    event.preventDefault();this.busy=true;this.error='';
    try{
      const response=await fetch(apiUrl(`/api/auth/${this.mode}`),{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:this.username,password:this.password})});
      const data=await response.json().catch(()=>undefined);
      if(!response.ok)throw Error(data?.detail||'Não foi possível concluir o acesso.');
      this.password='';this.onSuccess?.(data as LearnUser);
    }catch(error){this.error=error instanceof Error?error.message:'Não foi possível concluir o acesso.'}
    finally{this.busy=false}
  }
  render(){return html`<section class="learn-auth" aria-labelledby="learn-auth-title"><p class="learn-eyebrow">2T Learn</p><h1 id="learn-auth-title">${this.mode==='login'?'Entrar no Learn':'Criar conta do Learn'}</h1><p class="learn-auth-intro">Use um username e uma senha para manter seu progresso disponível nos seus dispositivos.</p>${this.error?html`<p class="learn-message" role="alert">${this.error}</p>`:nothing}<form @submit=${this.submit}><label>Username<input name="username" autocomplete="username" minlength="3" maxlength="32" required .value=${this.username} @input=${(e:Event)=>this.username=(e.target as HTMLInputElement).value}></label><label>Senha<input name="password" type="password" autocomplete=${this.mode==='login'?'current-password':'new-password'} minlength="8" maxlength="128" required .value=${this.password} @input=${(e:Event)=>this.password=(e.target as HTMLInputElement).value}></label><button class="button primary" type="submit" ?disabled=${this.busy}>${this.busy?'Aguarde…':this.mode==='login'?'Entrar':'Criar conta'}</button></form><button class="button button-ghost learn-auth-switch" @click=${()=>{this.mode=this.mode==='login'?'register':'login';this.error=''}}> ${this.mode==='login'?'Ainda não tenho conta':'Já tenho uma conta'}</button><p class="learn-privacy">O username é único. Não usamos Gmail nem login social.</p></section>`}
}
