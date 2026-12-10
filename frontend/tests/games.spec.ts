import { test, expect } from "@playwright/test";

test("Catálogo lista os dez jogos", async ({ page }) => {
  await page.goto("/#/games");
  await expect(page.locator(".arcade-tile")).toHaveCount(10);
  await expect(page.locator(".arcade-hub-heading p")).toHaveCount(0);
  await expect(page.locator(".arcade-directory-label")).toHaveText("Categorias");
  await expect(page.locator(".arcade-hub-heading h1")).toHaveText("Games");
  await page.getByRole("link", { name: "Jogar Sudoku" }).click();
  await expect(page.locator("arcade-sudoku .arcade-sudoku .sudoku-cell")).toHaveCount(81);
});

test("Games mantém a hierarquia compacta das outras áreas da 2T", async ({page}) => {
  await page.setViewportSize({width:1366,height:900});
  await page.goto("/#/games");
  const catalogTitle=await page.locator(".arcade-hub-heading h1").evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
  expect(catalogTitle).toBeLessThanOrEqual(40);
  for(const slug of ["snake","sudoku","2048","breakout","pong","palavra-secreta","digitacao","jogo-da-velha","reflexos","memoria"]){
    await page.goto("/#/games/"+slug);
    const title=page.locator(".arcade-game-heading h1");
    await expect(title).toBeVisible();
    const size=await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize));
    expect(size,`cabeçalho fora da escala em ${slug}`).toBeLessThanOrEqual(40);
    await expect(page.locator(".arcade-heading-mark")).toBeVisible();
  }
});

test('páginas de jogo identificam o título e mantêm retorno para Games', async ({page}) => {
  const games=[['snake','Snake'],['sudoku','Sudoku'],['2048','2048'],['breakout','Breakout'],['pong','Pong'],['palavra-secreta','Termo'],['digitacao','Digitação'],['jogo-da-velha','Jogo da Velha'],['reflexos','Reflexos'],['memoria','Memória']];
  for(const [slug,name] of games){
    await page.goto('/#/games/'+slug);
    await expect(page).toHaveTitle(`${name} · Games · 2T`);
    const crumbs=page.getByRole('navigation',{name:'Caminho da página'});
    await expect(crumbs.getByRole('link',{name:'Games'})).toHaveAttribute('href','#/games');
    await expect(crumbs.locator('[aria-current="page"]')).toHaveText(name);
  }
});

for(const width of [320,390,768,1024,1366,1920])for(const theme of ['dark','light']){
 test(`Games directory wraps categories at ${width}px (${theme})`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.goto('/#/games');
  await page.evaluate(t=>document.documentElement.dataset.theme=t,theme);
  await expect(page.locator('.arcade-tile')).toHaveCount(10);
  await expect(page.getByRole('group',{name:'Filtrar jogos por categoria'}).getByRole('button',{name:'Habilidade'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(const tab of await page.locator('.arcade-category-tabs button').all()){
    const box=await tab.boundingBox();expect(box).not.toBeNull();expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);
  }
  for(const name of await page.locator('.arcade-category-name').all()){
    const clipped=await name.evaluate(element=>element.scrollWidth>element.clientWidth);
    expect(clipped,`nome de categoria cortado em ${width}px`).toBe(false);
  }
 });
}

test("Todas as páginas de jogos carregam", async ({ page }) => {
  for (const slug of ["snake","sudoku","2048","breakout","pong","palavra-secreta","digitacao","jogo-da-velha","reflexos","memoria"]) {
    await page.goto("/#/games/" + slug);
    await expect(page.locator(".arcade-heading h1, .games-header h1")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();
  }
});

test("Tabuleiros, campos e botões principais aparecem", async ({ page }) => {
  await page.goto("/#/games/2048");
  await expect(page.locator(".arcade-2048 .tile")).toHaveCount(16);
  await page.goto("/#/games/sudoku");
  await expect(page.locator(".arcade-sudoku .sudoku-cell")).toHaveCount(81);
  await page.goto("/#/games/palavra-secreta");
  await expect(page.locator(".termo-keyboard .termo-key")).toHaveCount(26);
  await page.goto("/#/games/jogo-da-velha");
  await expect(page.locator(".arcade-tic-board button")).toHaveCount(9);
  const ticCellBeforeMove=await page.locator(".arcade-tic-board button").first().boundingBox();
  await page.locator(".arcade-tic-board button").first().click();
  await expect(page.locator(".arcade-tic-board button").first()).toHaveText("X");
  const ticCellAfterMove=await page.locator(".arcade-tic-board button").first().boundingBox();
  expect(ticCellAfterMove).not.toBeNull();expect(ticCellBeforeMove).not.toBeNull();
  expect(ticCellAfterMove!.width).toBeCloseTo(ticCellBeforeMove!.width,1);
  expect(ticCellAfterMove!.height).toBeCloseTo(ticCellBeforeMove!.height,1);
  await page.goto("/#/games/memoria");
  await expect(page.locator(".arcade-memory-board button")).toHaveCount(16);
  await page.goto("/#/games/digitacao");
  await expect(page.locator(".arcade-typing textarea")).toBeVisible();
  await page.goto("/#/games/reflexos");
  await page.locator(".arcade-reflex-area").click();
  await expect(page.locator(".arcade-reflex-area")).toContainText("Aguarde");
  await page.goto("/#/games/breakout");
  await expect(page.locator("arcade-breakout canvas")).toBeVisible();
  await page.goto("/#/games/pong");
  await expect(page.locator("arcade-pong canvas")).toBeVisible();
});

test("Snake continua jogável", async ({ page }) => {
  await page.goto("/#/games/snake");
  await expect(page.locator(".snake-board .snake-cell")).toHaveCount(400);
  await page.locator(".snake-overlay .snake-primary").click();
  await expect(page.locator(".snake-overlay")).toHaveCount(0);
});

test("Controles táteis do Snake formam um direcional estável no celular", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto("/#/games/snake");
  const up=await page.getByRole("button",{name:"Cima"}).boundingBox();
  const left=await page.getByRole("button",{name:"Esquerda"}).boundingBox();
  const down=await page.getByRole("button",{name:"Baixo"}).boundingBox();
  const right=await page.getByRole("button",{name:"Direita"}).boundingBox();
  expect(up).not.toBeNull();expect(left).not.toBeNull();expect(down).not.toBeNull();expect(right).not.toBeNull();
  expect(up!.x+up!.width/2).toBeCloseTo(down!.x+down!.width/2,1);
  expect(up!.y).toBeLessThan(down!.y);
  expect(left!.x).toBeLessThan(down!.x);
  expect(right!.x).toBeGreaterThan(down!.x);
  expect(left!.y).toBeCloseTo(down!.y,1);
  expect(right!.y).toBeCloseTo(down!.y,1);
});

test("Catálogo filtra por categoria e nome", async ({ page }) => {
  await page.goto("/#/games");
  await page.getByRole("button", { name: "Lógica", exact: true }).click();
  await expect(page.locator(".arcade-tile")).toHaveCount(2);
  await page.getByRole("button", { name: "Todos", exact: true }).click();
  await page.getByRole("searchbox", { name: "Buscar jogos" }).fill("Pong");
  await expect(page.locator(".arcade-tile")).toHaveCount(1);
  await page.getByRole("link", { name: "Jogar Pong" }).click();
  await expect(page.locator("arcade-pong canvas")).toBeVisible();
});

test("Layouts Games sem rolagem horizontal no celular e desktop", async ({ page }) => {
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const slug of ["", "snake", "sudoku", "2048", "breakout", "pong", "palavra-secreta", "digitacao", "jogo-da-velha", "reflexos", "memoria"]) {
      await page.goto("/#/games" + (slug ? "/" + slug : ""));
      await expect(page.locator(slug ? ".arcade-game, .games-section" : ".arcade-hub")).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow no game ${slug || "catálogo"} em ${width}px`).toBeLessThanOrEqual(2);
    }
  }
});

test("TERMO tem 6 linhas, teclado e feedback por posição", async ({page}) => {
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto("/#/games/palavra-secreta");
  await expect(page.locator(".termo-row")).toHaveCount(6);
  await expect(page.locator(".termo-cell")).toHaveCount(30);
  for (const letter of ["L","I","V","R","O"]) {
    await page.getByRole("button",{name:"Letra "+letter,exact:true}).click();
  }
  await page.getByRole("button",{name:"Confirmar"}).click();
  await expect(page.locator(".termo-row").first().locator(".is-correct")).toHaveCount(5);
  await expect(page.locator(".termo-result")).toContainText("LIVRO");
  await page.getByRole("button",{name:"Nova palavra"}).click();
  await expect(page.locator(".termo-result")).toHaveCount(0);
});

test("2048 solta peças na coluna, combina e permite desfazer", async ({page}) => {
  await page.addInitScript(() => {
    localStorage.removeItem("2t.games.2048-drop.session.v1");
    Math.random = () => 0;
  });
  await page.goto("/#/games/2048");
  await expect(page.locator(".g2048-grid .tile")).toHaveCount(16);
  await page.getByRole("button",{name:"Soltar 2 na coluna 2"}).click();
  await expect(page.locator(".g2048-grid .tile").nth(13)).toHaveText("2");
  await page.getByRole("button",{name:"Soltar 2 na coluna 2"}).click();
  await expect(page.locator(".g2048-grid .tile").nth(13)).toHaveText("4");
  await expect(page.locator(".g2048-scorebar").first()).toContainText("4");
  await page.getByRole("button",{name:"Desfazer jogada"}).click();
  await expect(page.locator(".g2048-grid .tile").nth(13)).toHaveText("2");
});

test("Memória tem prévia e inicia com cartas fechadas", async ({page}) => {
  await page.goto("/#/games/memoria");
  await expect(page.locator(".memory-grid .memory-card")).toHaveCount(16);
  await expect(page.locator(".memory-stats")).toContainText("0 / 8");
  await page.getByRole("button",{name:"Fácil"}).click();
  await expect(page.locator(".memory-grid .memory-card")).toHaveCount(8);
  await page.getByRole("button",{name:"Médio"}).click();
  await expect(page.locator(".memory-grid .memory-card")).toHaveCount(16);
  await page.getByRole("button",{name:"Começar partida"}).click();
  await expect(page.locator(".memory-grid .is-face-up")).toHaveCount(16);
  await expect(page.locator(".memory-board-message")).toHaveCount(0,{timeout:5000});
  await page.locator(".memory-grid .memory-card").first().click();
  await expect(page.locator(".memory-grid .is-face-up")).toHaveCount(1);
  await page.getByRole("button",{name:"Nova rodada"}).click();
  await expect(page.getByRole("button",{name:"Começar partida"})).toBeVisible();
});

test("Digitação oferece frases em inglês",async({page})=>{
  await page.goto("/#/games/digitacao");
  await page.getByLabel("Idioma").selectOption("en");
  await expect(page.locator(".arcade-typing-text")).toHaveText(/^(Learning|Technology|Good decisions|A strong study routine)/);
});

test("TERMO permite escolher uma posição no meio da palavra",async({page})=>{
  await page.addInitScript(() => { Math.random = () => 0; });
  await page.goto("/#/games/palavra-secreta");
  const cell=page.locator(".termo-row").first().locator(".termo-cell").nth(2);
  await cell.click();await page.keyboard.press("V");
  await expect(cell).toHaveText("V");
  await expect(page.locator(".termo-row").first().locator(".termo-cell").nth(3)).toHaveAttribute("aria-pressed","true");
});

test("Pong cria convite, conecta um convidado e libera os dois lados",async({page})=>{
  const room="pongroom1234";
  const rooms=new Map<string,{host?:any;guest?:any}>();
  const guestInputs:number[]=[];
  await page.context().route("**/call/health",route=>route.fulfill({json:{status:"ok",mode:"single-process",media:false}}));
  await page.context().routeWebSocket(/\/games\/pong\/ws$/,socket=>{
    socket.onMessage(raw=>{
      const message=JSON.parse(String(raw));
      if(message.type==="create"){
        rooms.set(room,{host:socket});socket.send(JSON.stringify({type:"created",room}));
      }else if(message.type==="join"){
        const session=rooms.get(message.room)!;session.guest=socket;
        socket.send(JSON.stringify({type:"joined"}));session.host?.send(JSON.stringify({type:"opponent_joined"}));
      }else if(message.type==="start")rooms.get(room)?.guest?.send(JSON.stringify({type:"start"}));
      else if(message.type==="state")rooms.get(room)?.guest?.send(JSON.stringify(message));
      else if(message.type==="paddle")guestInputs.push(message.y);
      else if(message.type==="ping")socket.send('{"type":"pong"}');
    });
  });
  await page.goto("/#/games/pong");
  await page.getByRole("button",{name:"Jogar com amigo"}).click();
  await expect(page.locator(".pong-invite-actions code")).toHaveText(room);
  const guest=await page.context().newPage();
  await guest.goto(`/#/games/pong/${room}`);
  await expect(page.locator(".pong-lobby")).toContainText("Os dois jogadores estão prontos");
  await expect(guest.locator(".pong-lobby")).toContainText("Conectado");
  await page.getByRole("button",{name:"Jogar",exact:true}).click();
  await expect.poll(()=>guest.locator("arcade-pong").evaluate(element=>(element as HTMLElement&{status:string}).status)).toBe("playing");
  await expect(guest.locator(".arcade-status")).toContainText("Você controla a plataforma da direita");
  await guest.keyboard.press("ArrowDown");
  await expect.poll(()=>guestInputs.length).toBeGreaterThan(0);
  await guest.close();
});

test("Sudoku destaca contexto e mostra progresso",async ({page})=>{
  await page.goto("/#/games/sudoku");
  await expect(page.locator(".sudoku-progress-track")).toBeVisible();
  await page.locator(".arcade-sudoku .sudoku-cell").nth(12).click();
  await expect(page.locator(".arcade-sudoku .sudoku-cell").nth(12)).toHaveClass(/selected/);
  expect(await page.locator(".arcade-sudoku .sudoku-cell.related").count()).toBeGreaterThan(10);
});

test("Sudoku Extremo começa com menos pistas",async({page})=>{
  await page.goto("/#/games/sudoku");
  await page.getByLabel("Dificuldade").selectOption("3");
  const clues=await page.locator(".arcade-sudoku .sudoku-cell.given").count();
  expect(clues).toBeGreaterThanOrEqual(17);expect(clues).toBeLessThanOrEqual(28);
});

test("Jogo da Velha mantém o tamanho das casas ao marcar",async({page})=>{
  await page.goto("/#/games/jogo-da-velha");
  for(const width of [320,390,768]){
    await page.setViewportSize({width,height:900});await page.getByRole("button",{name:"Nova partida"}).click();
    const cell=page.locator(".arcade-tic-board button").first(),before=await cell.boundingBox();
    await cell.click();const after=await cell.boundingBox();
    expect(before).not.toBeNull();expect(after).not.toBeNull();
    expect(after!.width).toBeCloseTo(before!.width,1);expect(after!.height).toBeCloseTo(before!.height,1);
  }
});

test("TERMO cabe em celulares estreitos nos dois temas",async({page})=>{
 for(const width of [320,390])for(const theme of ["dark","light"]){
  await page.setViewportSize({width,height:844});
  await page.goto("/#/games/palavra-secreta");
  await page.evaluate(value=>document.documentElement.dataset.theme=value,theme);
  await expect(page.locator(".termo-topline")).toBeVisible();
  await expect(page.locator(".termo-keyboard .termo-key")).toHaveCount(26);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  for(const selector of [".termo-topline",".termo-play",".termo-keyboard"]){
   const box=await page.locator(selector).boundingBox();
   expect(box).not.toBeNull();
   expect(box!.x).toBeGreaterThanOrEqual(0);
   expect(box!.x+box!.width).toBeLessThanOrEqual(width+1);
  }
 }
});

