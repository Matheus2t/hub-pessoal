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
  @property({type:Boolean}) canUsePreview=false;
  @property({attribute:false}) onPreview?:()=>void;
  onSuccess?: (user:LearnUser)=>void;
  private previewDefaultsApplied=false;

  protected updated(){
    if(this.isPreviewLogin()&&!this.previewDefaultsApplied){this.previewDefaultsApplied=true;this.username='matheus';this.password='matheus';}
  }

  private isPreviewLogin():boolean{return this.canUsePreview&&!!this.externalError&&this.mode==='login'}

  private async submit(event:Event){
    event.preventDefault();this.busy=true;this.error='';
    try{
      if(this.isPreviewLogin()){
        if(this.username.trim().toLowerCase()!=='matheus'||this.password!=='matheus')throw Error('Use o acesso de demonstração: username matheus e senha matheus.');
        this.password='';this.onPreview?.();return;
      }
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

  render(){
    const registering=this.mode==='register';
    const previewLogin=this.isPreviewLogin();
    return html`
      <section class="learn-auth" aria-labelledby="learn-auth-title">
        <p class="learn-eyebrow">2T Learn</p>
        <h1 id="learn-auth-title">${registering?'Criar conta':'Entrar'}</h1>
        ${this.externalError?html`<div class="learn-auth-feedback" role="alert"><p>${this.externalError}</p><button class="learn-auth-retry" type="button" ?disabled=${this.busy} @click=${()=>this.onRetry?.()}>Tentar novamente</button></div>`:nothing}
        ${this.error?html`<p class="learn-auth-error" role="alert">${this.error}</p>`:nothing}
        ${this.canUsePreview&&this.externalError?html`<div class="learn-auth-preview"><p>Esta demonstração usa dados locais do preview; nenhuma conta é criada.</p><p class="learn-auth-preview__credentials">Acesso padrão: username <strong>matheus</strong> · senha <strong>matheus</strong>.</p><button class="learn-auth-preview__button" type="button" @click=${()=>this.onPreview?.()}>Abrir demonstração A1–B1</button></div>`:nothing}
        <form @submit=${this.submit}>
          <label for="learn-auth-username">Username
            <input id="learn-auth-username" name="username" autocomplete="username" minlength="3" maxlength="32" required aria-describedby=${registering?'learn-auth-username-hint':nothing} .value=${this.username} @input=${(e:Event)=>this.username=(e.target as HTMLInputElement).value}>
            ${registering?html`<span id="learn-auth-username-hint" class="learn-auth-hint">3–32 caracteres · a–z, 0–9, _ ou -</span>`:nothing}
          </label>
          <label for="learn-auth-password">Senha
            <input id="learn-auth-password" name="password" type="password" autocomplete=${registering?'new-password':'current-password'} minlength=${previewLogin?1:8} maxlength="128" required aria-describedby=${registering?'learn-auth-password-hint':nothing} .value=${this.password} @input=${(e:Event)=>this.password=(e.target as HTMLInputElement).value}>
            ${registering?html`<span id="learn-auth-password-hint" class="learn-auth-hint">Mínimo de 8 caracteres.</span>`:nothing}
          </label>
          <button class="button primary" type="submit" ?disabled=${this.busy||!!this.externalError&&!previewLogin}>${this.busy?'Aguarde…':registering?'Criar conta':'Entrar'}</button>
        </form>
        <p class="learn-auth-switch-row">
          <span>${registering?'Já tem uma conta?':'Ainda não tem conta?'}</span>
          <button class="learn-auth-switch" type="button" ?disabled=${this.busy} @click=${()=>{this.mode=registering?'login':'register';this.error='';this.password=''}}>${registering?'Entrar':'Criar conta'}</button>
        </p>
      </section>
    `;
  }
}
