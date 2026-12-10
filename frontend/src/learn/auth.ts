import {html,nothing} from 'lit';
import {customElement,property,state} from 'lit/decorators.js';
import type {User} from '@supabase/supabase-js';
import {LightElement} from '../ui';
import {learnSupabase,usernameEmail} from './supabase-client';
declare const __2T_LEARN_DEMO_USERNAME__: string;
declare const __2T_LEARN_DEMO_PASSWORD__: string;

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
  @state() private demoSelected=false;
  @property() externalError='';
  @property() onRetry?:()=>void;
  @property({type:Boolean}) canUseDemo=false;
  @property({attribute:false}) onDemo?:()=>boolean;
  onSuccess?: (user:LearnUser)=>void;
  private demoDefaultsApplied=false;

  protected updated(){
    if(this.isDemoLogin()&&!this.demoDefaultsApplied){this.demoDefaultsApplied=true;this.username=__2T_LEARN_DEMO_USERNAME__;this.password=__2T_LEARN_DEMO_PASSWORD__;}
  }

  private isDemoLogin():boolean{return this.canUseDemo&&this.mode==='login'&&(this.demoSelected||!!this.externalError)}
  private selectDemo(){this.demoSelected=true;this.demoDefaultsApplied=true;this.username=__2T_LEARN_DEMO_USERNAME__;this.password=__2T_LEARN_DEMO_PASSWORD__;this.error=''}

  private async submit(event:Event){
    event.preventDefault();this.busy=true;this.error='';
    try{
      if(this.isDemoLogin()){
        if(this.username.trim().toLowerCase()!==__2T_LEARN_DEMO_USERNAME__||this.password!==__2T_LEARN_DEMO_PASSWORD__)throw Error(`A demonstração usa username ${__2T_LEARN_DEMO_USERNAME__} e senha ${__2T_LEARN_DEMO_PASSWORD__}.`);
        if(!this.onDemo?.())throw Error('Não foi possível iniciar a demonstração neste navegador.');
        this.password='';return;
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
    const demoLogin=this.isDemoLogin();
    return html`
      <section class="learn-auth" aria-labelledby="learn-auth-title">
        <p class="learn-eyebrow">2T Learn</p>
        <h1 id="learn-auth-title">${registering?'Criar conta':'Entrar'}</h1>
        ${this.externalError&&!demoLogin?html`<div class="learn-auth-feedback" role="alert"><p>${this.externalError}</p><button class="learn-auth-retry" type="button" ?disabled=${this.busy} @click=${()=>this.onRetry?.()}>Tentar novamente</button></div>`:nothing}
        ${demoLogin?html`<div class="learn-auth-preview" role="note"><p>Demonstração local: username <strong>${__2T_LEARN_DEMO_USERNAME__}</strong> e senha <strong>${__2T_LEARN_DEMO_PASSWORD__}</strong>.</p><p>O progresso fica separado neste navegador. Não é uma conta, não sincroniza e não acessa dados de usuários.</p></div>`:this.canUseDemo&&!registering?html`<div class="learn-auth-preview" role="note"><p>Você também pode experimentar o Learn sem criar uma conta.</p><p>Username <strong>${__2T_LEARN_DEMO_USERNAME__}</strong> · senha <strong>${__2T_LEARN_DEMO_PASSWORD__}</strong></p><button class="learn-auth-demo-button" type="button" ?disabled=${this.busy} @click=${()=>this.selectDemo()}>Usar demonstração local</button></div>`:nothing}
        ${this.error?html`<p class="learn-auth-error" role="alert">${this.error}</p>`:nothing}
        <form @submit=${this.submit}>
          <label for="learn-auth-username">Username
            <input id="learn-auth-username" name="username" autocomplete="username" minlength="3" maxlength="32" required aria-describedby=${registering?'learn-auth-username-hint':nothing} .value=${this.username} @input=${(e:Event)=>this.username=(e.target as HTMLInputElement).value}>
            ${registering?html`<span id="learn-auth-username-hint" class="learn-auth-hint">3–32 caracteres · a–z, 0–9, _ ou -</span>`:nothing}
          </label>
          <label for="learn-auth-password">Senha
            <input id="learn-auth-password" name="password" type="password" autocomplete=${registering?'new-password':'current-password'} minlength=${demoLogin?1:8} maxlength="128" required aria-describedby=${registering?'learn-auth-password-hint':nothing} .value=${this.password} @input=${(e:Event)=>this.password=(e.target as HTMLInputElement).value}>
            ${registering?html`<span id="learn-auth-password-hint" class="learn-auth-hint">Mínimo de 8 caracteres.</span>`:nothing}
          </label>
          <button class="button primary" type="submit" ?disabled=${this.busy||!!this.externalError&&!demoLogin}>${this.busy?'Aguarde…':registering?'Criar conta':'Entrar'}</button>
        </form>
        ${demoLogin?nothing:html`<p class="learn-auth-switch-row">
          <span>${registering?'Já tem uma conta?':'Ainda não tem conta?'}</span>
          <button class="learn-auth-switch" type="button" ?disabled=${this.busy} @click=${()=>{this.mode=registering?'login':'register';this.error='';this.password=''}}>${registering?'Entrar':'Criar conta'}</button>
        </p>`}
      </section>
    `;
  }
}
