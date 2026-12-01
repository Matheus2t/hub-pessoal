import {html,nothing} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import type {User} from '@supabase/supabase-js';
import {LightElement} from '../ui';
import {learnSupabase,usernameEmail} from './supabase-client';

export interface LearnUser {id:string;username:string}

function publicUser(user:User):LearnUser{
  return {id:user.id,username:String(user.app_metadata.learn_display_username||user.app_metadata.learn_username||'')};
}

@customElement('learn-auth')
export class LearnAuth extends LightElement {
  @state() private mode:'login'|'register'='login';
  @state() private username='';
  @state() private password='';
  @state() private error='';
  @state() private busy=false;
  @property() externalError='';
  @property() onRetry?:()=>void;
  onSuccess?: (user:LearnUser)=>void;

  private async submit(event:Event){
    event.preventDefault();this.busy=true;this.error='';
    try{
      const supabase=await learnSupabase();
      if(this.mode==='register'){
        const {error}=await supabase.functions.invoke('learn-register',{body:{username:this.username,password:this.password}});
        if(error){
          let message=error.message;
          if(error.context instanceof Response){const details=await error.context.clone().json().catch(()=>undefined);message=details?.error||message}
          throw Error(message);
        }
      }
      const {data,error}=await supabase.auth.signInWithPassword({email:usernameEmail(this.username),password:this.password});
      if(error||!data.user)throw Error(this.mode==='login'?'Username ou senha inválidos.':'Conta criada, mas não foi possível iniciar a sessão. Entre com seu username e senha.');
      this.password='';this.onSuccess?.(publicUser(data.user));
    }catch(error){this.error=error instanceof Error?error.message:'Não foi possível concluir o acesso.'}
    finally{this.busy=false}
  }

  render(){return html`<section class="learn-auth" aria-labelledby="learn-auth-title"><p class="learn-eyebrow">2T Learn</p><h1 id="learn-auth-title">${this.mode==='login'?'Entrar no Learn':'Criar conta do Learn'}</h1><p class="learn-auth-intro">Entre com seu username e senha para acessar o Learn.</p>${this.externalError?html`<p class="learn-message" role="alert">${this.externalError}</p><button class="button" ?disabled=${this.busy} @click=${()=>this.onRetry?.()}>Tentar novamente</button>`:nothing}${this.error?html`<p class="learn-message" role="alert">${this.error}</p>`:nothing}<form @submit=${this.submit}><label>Username<input name="username" autocomplete="username" minlength="3" maxlength="32" required .value=${this.username} @input=${(e:Event)=>this.username=(e.target as HTMLInputElement).value}><span class="learn-auth-hint">3 a 32 caracteres: letras, números, hífen ou sublinhado.</span></label><label>Senha<input name="password" type="password" autocomplete=${this.mode==='login'?'current-password':'new-password'} minlength="8" maxlength="128" required .value=${this.password} @input=${(e:Event)=>this.password=(e.target as HTMLInputElement).value}></label><button class="button primary" type="submit" ?disabled=${this.busy||!!this.externalError}>${this.busy?'Aguarde…':this.mode==='login'?'Entrar':'Criar conta'}</button></form><button class="button button-ghost learn-auth-switch" ?disabled=${this.busy} @click=${()=>{this.mode=this.mode==='login'?'register':'login';this.error='';this.password=''}}> ${this.mode==='login'?'Ainda não tenho conta':'Já tenho uma conta'}</button><p class="learn-privacy">Username único · Sem Gmail ou login social · Senha mínima de 8 caracteres</p></section>`}
}
