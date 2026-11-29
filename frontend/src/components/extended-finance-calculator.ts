import { html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { LightElement, icon, money, parseBrazilian } from '../ui';
import { convertPeriod, formatUnitNumber, periodAsMonths } from '../calculator-units';
import {
  calculateClt, cltRates, compareHousing, simulateAmortization, simulateRetirement,
  type CltRegime, type ExtraMode, type FinancePoint, type LoanSystem,
} from '../extended-finance';
import './form-field';
import './panel-workspace';
import './year-navigation';
import './unit-select';

type Kind = 'retirement' | 'housing' | 'amortization' | 'clt';
type Field = { key: string; label: string; unit: string; value: string; min: number; max: number; integer?: boolean; advanced?: boolean; hint?: string };
const field = (key: string, label: string, unit: string, value: string, max: number, advanced = false, integer = false, min = 0, hint = ''): Field =>
  ({ key, label, unit, value, min, max, integer, advanced, hint });
/** Interpret formatted Brazilian thousands in monetary fields. */
const parseFinanceField = (value: string, unit: string): number => {
  const raw = value.trim().replace(/R\$|\s/g, '');
  if (unit === 'R$' && /^-?\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ''));
  return parseBrazilian(value);
};
const configurations: Record<Kind, { title: string; button: string; note: string; fields: Field[] }> = {
  retirement: {
    title: 'Aposentadoria', button: 'Projetar aposentadoria',
    note: 'Planejamento de patrimônio próprio, não cálculo de benefício do INSS. Aportes mensais constantes em valores nominais, ao fim de cada mês.',
    fields: [
      field('currentAge','Idade atual','anos','30',99,false,true,18),
      field('retirementAge','Idade de aposentadoria','anos','65',100,false,true,19),
      field('currentAssets','Patrimônio já investido','R$','25.000,00',1e10),
      field('monthlyContribution','Aporte mensal que pretendo investir','R$','1.000,00',1e8,true),
      field('desiredIncome','Renda mensal desejada, de hoje','R$','5.000,00',1e8),
      field('annualReturn','Rentabilidade efetiva anual','% a.a.','8',40,true),
      field('inflation','Inflação anual estimada','% a.a.','4',30,true),
      field('withdrawalRate','Taxa anual de retirada','% a.a.','4',20,true,false,0.01),
    ]
  },
  housing: {
    title: 'Aluguel x Financiamento', button: 'Comparar cenários',
    note: 'A comparação considera o mesmo dinheiro inicial para as duas opções. Quem gastar menos por mês com moradia investe a diferença.',
    fields: [
      field('propertyPrice','Preço do imóvel','R$','400.000,00',1e10,false,false,0.01),
      field('downPercent','Entrada do imóvel','%','20',100,false,false,0,'Porcentagem do preço paga à vista'),
      field('rent','Aluguel por mês (hoje)','R$','2.000,00',1e8),
      field('mortgageRate','Juros do financiamento por ano','% a.a.','11',100),
      field('mortgageYears','Anos para quitar o financiamento','anos','30',50,false,true,1,'Prazo do contrato com o banco'),
      field('horizonYears','Por quantos anos comparar?','anos','20',50,false,true,1,'Não altera o prazo do financiamento'),
      field('closingPercent','Documentação e taxas da compra','% do imóvel','4',20,true,false,0,'ITBI, escritura, registro e despesas iniciais'),
      field('rentGrowth','Aumento do aluguel por ano','% a.a.','4',30,true),
      field('propertyGrowth','Valorização do imóvel por ano','% a.a.','4',30,true),
      field('investmentReturn','Rendimento dos investimentos por ano','% a.a.','8',40,true),
      field('ownerMonthlyCosts','Despesas extras de quem compra, por mês','R$','300,00',1e8,true,false,0,'Gastos adicionais que não existiriam ao alugar'),
    ]
  },
  amortization: {
    title: 'Calculadora de amortização', button: 'Simular amortização',
    note: 'Cada parcela já reduz o saldo devedor. Informe saldo, taxa e prazo; use as opções recolhidas apenas para antecipar pagamentos além da parcela.',
    fields: [
      field('principal','Saldo devedor inicial','R$','250.000,00',1e10,false,false,0.01),
      field('annualRate','Taxa efetiva anual','% a.a.','11',100),
      field('months','Prazo restante','meses','20',600,false,true,1),
      field('extraLump','Pagamento único para antecipar','R$','0',1e10,true,false,0,'Valor adicional após a parcela do mês escolhido.'),
      field('extraMonth','Mês da amortização única','mês','12',600,true,true,1,'Após qual parcela aplicar o valor único.'),
      field('extraMonthly','Pagamento mensal adicional','R$','0',1e8,true,false,0,'Valor adicional pago todos os meses, após a parcela.'),
    ]
  },
  clt: {
    title: 'Custo de funcionário CLT', button: 'Calcular custo CLT',
    note: 'Provisão contábil média por mês: 13º e adicional de férias são distribuídos em 12 meses. O desembolso real varia conforme o calendário e as regras da categoria.',
    fields: [
      field('salary','Salário bruto mensal por funcionário','R$','3.500,00',1e8,false,false,0.01),
      field('employees','Quantidade de funcionários','pessoas','1',10000,false,true,1),
      field('projectionYears','Anos de projeção','anos','5',30,false,true,1),
      field('benefits','Benefícios mensais','R$','600,00',1e8),
      field('transport','Vale-transporte — custo da empresa','R$','200,00',1e8),
      field('otherMonthly','Outros custos mensais não salariais','R$','0',1e8),
      field('inssEmployer','INSS patronal','%','20',100,true),
      field('rat','RAT/FAP efetivo','%','2',100,true),
      field('thirdParties','Terceiros/outras entidades','%','5,8',100,true),
      field('fgts','FGTS','%','8',100,true),
      field('salaryGrowth','Aumento salarial anual estimado','% a.a.','0',30,true),
      field('benefitsGrowth','Reajuste anual de benefícios/custos','% a.a.','0',30,true),
      field('contingencyPercent','Reserva gerencial opcional sobre folha','%','0',30,true),
    ]
  },
};
type Output =
  | { kind: 'retirement'; data: ReturnType<typeof simulateRetirement> }
  | { kind: 'housing'; data: ReturnType<typeof compareHousing> }
  | { kind: 'amortization'; data: ReturnType<typeof simulateAmortization> }
  | { kind: 'clt'; data: ReturnType<typeof calculateClt> };
type Summary = { label: string; amount: number; unit?: string; detail?: string };

@customElement('extended-finance-calculator')
export class ExtendedFinanceCalculator extends LightElement {
  @property() kind: Kind = 'retirement';
  @state() private values: Record<string, string> = {};
  @state() private errors: Record<string, string> = {};
  @state() private output: Output | null = null;
  @state() private error = '';
  @state() private stale = false;
  @state() private tablePage = 0;
  @state() private chartIndex = -1;
  @state() private graphWidth = 790;
  private chartResize?: ResizeObserver;
  private observedChart?: HTMLElement;
  @state() private advancedOpen = false;
  @state() private system: LoanSystem = 'price';
  @state() private amortizationPeriodUnit: 'months' | 'years' = 'years';
  @state() private mode: ExtraMode = 'term';
  @state() private regime: CltRegime = 'general';
  @state() private retirementMode: 'goal' | 'contribution' = 'goal';
  connectedCallback() { super.connectedCallback(); this.classList.add('workspace-v2', 'calculator-workspace', 'extended-calculator'); }
  protected updated() {
    const chart = this.querySelector<HTMLElement>('.extended-chart-terminal') ?? undefined;
    if (chart !== this.observedChart) {
      this.chartResize?.disconnect();
      this.observedChart = chart;
      if (chart && typeof ResizeObserver !== 'undefined') {
        this.chartResize = new ResizeObserver(entries => {
          const next = Math.max(240, Math.round(entries[0].contentRect.width));
          if (Math.abs(next - this.graphWidth) > 1) this.graphWidth = next;
        });
        this.chartResize.observe(chart);
      }
    }
  }
  disconnectedCallback() {
    this.chartResize?.disconnect();
    this.observedChart = undefined;
    super.disconnectedCallback();
  }
  protected willUpdate(changes: Map<PropertyKey, unknown>) {
    if (changes.has('kind') || !Object.keys(this.values).length) {
      this.values = Object.fromEntries(configurations[this.kind].fields.map(f => [f.key, f.value]));
      this.output = null; this.errors = {}; this.error = ''; this.stale = false; this.tablePage = 0; this.chartIndex = -1; this.advancedOpen = false; this.retirementMode = 'goal';
      this.amortizationPeriodUnit = 'years';
    }
  }
  private change(event: CustomEvent<{ name: string; value: string }>) {
    this.values = { ...this.values, [event.detail.name]: event.detail.value };
    this.errors = { ...this.errors, [event.detail.name]: '' };
    this.stale = !!this.output;
    this.error = '';
  }
  private selectSystem(event: Event) { this.system = (event.target as HTMLSelectElement).value as LoanSystem; this.stale = !!this.output; }
  private selectMode(event: Event) { this.mode = (event.target as HTMLSelectElement).value as ExtraMode; this.stale = !!this.output; }
  private changeAmortizationPeriod(event: CustomEvent<{ value: string }>) {
    const next = event.detail.value as 'months' | 'years';
    const current = parseFinanceField(this.values.months ?? '', 'meses');
    if (Number.isFinite(current)) this.values = {
      ...this.values,
      months: formatUnitNumber(convertPeriod(current, this.amortizationPeriodUnit, next), 4),
    };
    this.amortizationPeriodUnit = next;
    this.errors = { ...this.errors, months: '' };
    this.stale = !!this.output;
    this.error = '';
  }
  private selectRegime(event: Event) {
    this.regime = (event.target as HTMLSelectElement).value as CltRegime;
    this.values = { ...this.values, ...Object.fromEntries(Object.entries(cltRates[this.regime]).map(([key, value]) => [key, String(value).replace('.', ',')])) };
    this.stale = !!this.output;
  }
  private async calculate(event: Event) {
    event.preventDefault();
    const entries = configurations[this.kind].fields;
    const data: Record<string, number> = {};
    const errors: Record<string, string> = {};
    for (const f of entries) {
      if (this.kind === 'amortization' && f.key === 'extraMonth' && !(data.extraLump > 0)) {
        data[f.key] = 1;
        continue;
      }
      const raw = this.kind === 'retirement' && f.key === 'monthlyContribution' && this.retirementMode === 'goal'
        ? 0 : parseFinanceField(this.values[f.key] ?? '', f.unit);
      const amortizationTerm = this.kind === 'amortization' && f.key === 'months';
      const n = amortizationTerm ? periodAsMonths(raw, this.amortizationPeriodUnit) : raw;
      data[f.key] = n;
      const min = amortizationTerm ? 1 : f.min;
      const max = amortizationTerm ? 600 : f.max;
      const integerRequired = f.integer && !(amortizationTerm && this.amortizationPeriodUnit === 'years');
      if (!Number.isFinite(n) || n < min || n > max || (integerRequired && !Number.isInteger(n))) {
        errors[f.key] = amortizationTerm
          ? this.amortizationPeriodUnit === 'years' ? 'Informe um prazo de até 50 anos; frações representam meses.' : 'Informe entre 1 e 600 meses.'
          : f.integer ? `Informe um inteiro entre ${f.min} e ${f.max}.` : `Informe um valor entre ${f.min} e ${f.max}.`;
      }
    }
    if (this.kind === 'retirement' && data.retirementAge <= data.currentAge) errors.retirementAge = 'Precisa ser maior que a idade atual.';
    if (this.kind === 'amortization' && data.extraLump > 0 && data.extraMonth > data.months) errors.extraMonth = 'O mês deve estar dentro do prazo restante.';
    this.errors = errors;
    this.error = '';
    if (Object.keys(errors).length) {
      if (configurations[this.kind].fields.some(f => f.advanced && errors[f.key])) this.advancedOpen = true;
      await this.updateComplete;
      this.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    try {
      switch (this.kind) {
        case 'retirement': this.output = { kind: 'retirement', data: simulateRetirement({ ...data, mode: this.retirementMode } as unknown as Parameters<typeof simulateRetirement>[0]) }; break;
        case 'housing': this.output = { kind: 'housing', data: compareHousing({ ...data, system: this.system } as Parameters<typeof compareHousing>[0]) }; break;
        case 'amortization': this.output = { kind: 'amortization', data: simulateAmortization({ ...data, system: this.system, mode: this.mode } as Parameters<typeof simulateAmortization>[0]) }; break;
        case 'clt': this.output = { kind: 'clt', data: calculateClt(data as unknown as Parameters<typeof calculateClt>[0]) }; break;
      }
      this.stale = false;
      this.tablePage = 0;
      this.chartIndex = -1;
    } catch (e) { this.error = e instanceof Error ? e.message : 'Não foi possível calcular com esses parâmetros.'; }
  }
  private renderField(f: Field) {
    const amortizationTerm = this.kind === 'amortization' && f.key === 'months';
    const unit = amortizationTerm ? this.amortizationPeriodUnit === 'years' ? 'anos' : 'meses' : f.unit;
    const hint = amortizationTerm
      ? this.amortizationPeriodUnit === 'years' ? 'Frações representam meses (1,5 ano = 18 parcelas).' : 'Informe entre 1 e 600 parcelas mensais.'
      : f.hint || '';
    return html`<form-field .name=${f.key} .idPrefix=${'extended-' + this.kind} .label=${f.label} .unit=${unit} .value=${this.values[f.key] || ''} .integer=${amortizationTerm ? this.amortizationPeriodUnit === 'months' : !!f.integer} .hint=${hint} .error=${this.errors[f.key] || ''}></form-field>`;
  }

  private goalPreview(): ReturnType<typeof simulateRetirement> | null {
    if (this.kind !== 'retirement' || this.retirementMode !== 'goal') return null;
    try {
      const input = Object.fromEntries(configurations.retirement.fields.map(f => [
        f.key, f.key === 'monthlyContribution' ? 0 : parseFinanceField(this.values[f.key] ?? '', f.unit)
      ])) as Record<string, number>;
      if (!Number.isInteger(input.currentAge) || !Number.isInteger(input.retirementAge)) return null;
      return simulateRetirement({ ...input, mode: 'goal' } as unknown as Parameters<typeof simulateRetirement>[0]);
    } catch { return null; }
  }
  private changeRetirementMode(mode: 'goal' | 'contribution') {
    this.retirementMode = mode;
    this.stale = !!this.output;
    this.error = '';
  }

  private summary(): Summary[] {
    const out = this.output;
    if (!out) return [];
    switch (out.kind) {
      case 'retirement': return out.data.mode === 'goal' ? [
        { label: 'Aporte mensal necessário', amount: out.data.usedMonthlyContribution },
        { label: 'Patrimônio ao se aposentar', amount: out.data.finalAssets },
        { label: 'Meta de patrimônio', amount: out.data.targetAssets },
      ] : [
        { label: 'Patrimônio projetado', amount: out.data.finalAssets },
        { label: 'Renda mensal estimada em reais de hoje', amount: out.data.projectedMonthlyIncomeToday },
        { label: 'Aporte necessário para sua meta', amount: out.data.requiredMonthlyContribution },
      ];
      case 'housing': return [
        { label: 'Total que você teria se comprasse', amount: out.data.buyWealth, detail: 'Valor do imóvel − dívida + investimentos' },
        { label: 'Total investido se continuasse alugando', amount: out.data.rentWealth, detail: 'Dinheiro que não foi gasto na compra, aplicado' },
        { label: Math.abs(out.data.difference) < 0.01 ? 'Resultado da comparação' :
            out.data.difference > 0 ? 'Comprar termina com mais' : 'Alugar termina com mais',
          amount: Math.abs(out.data.difference),
          detail: Math.abs(out.data.difference) < 0.01 ? 'Mesmo resultado nas duas opções' :
            `Diferença após ${out.data.comparisonYears} ${out.data.comparisonYears===1?'ano':'anos'}` },
      ];
      case 'amortization': return this.hasAmortizationExtras(out) ? [
        { label: 'Juros economizados com antecipações', amount: out.data.interestSaved },
        { label: 'Prazo reduzido', amount: out.data.monthsSaved, unit: 'meses' },
        { label: 'Novo total a pagar', amount: out.data.accelerated.totalPaid },
      ] : [
        { label: 'Juros estimados até quitar', amount: out.data.baseline.totalInterest },
        { label: 'Primeira parcela estimada', amount: out.data.baseline.firstPayment },
        { label: 'Prazo para quitar', amount: out.data.baseline.rows.length, unit: 'meses' },
      ];
      case 'clt': return [
        { label: out.data.employees === 1 ? 'Custo médio mensal' : 'Custo mensal da equipe', amount: out.data.teamMonthlyCost },
        { label: out.data.employees === 1 ? 'Custo anual estimado' : 'Custo anual da equipe', amount: out.data.teamAnnualCost },
        { label: 'Custo total no horizonte', amount: out.data.totalProjectedCost },
      ];
    }
  }
  private resultExplanation(): string {
    const out = this.output;
    if (!out) return '';
    if (out.kind === 'retirement') return out.data.mode === 'goal'
      ? 'O aporte mensal é estimado para alcançar a renda desejada, considerando patrimônio atual e as taxas informadas.'
      : 'A renda projetada vem do aporte escolhido, do patrimônio atual e das taxas informadas.';
    if (out.kind === 'housing') return 'A comparação usa o patrimônio líquido ao final do período: imóvel menos dívida mais investimentos, contra os investimentos de quem aluga.';
    if (out.kind === 'amortization') return this.hasAmortizationExtras(out)
      ? 'Cada parcela amortiza o saldo. A economia compara os juros do cronograma original com os pagamentos antecipados informados.'
      : 'A cada parcela, os juros são calculados sobre o saldo e o restante reduz a dívida; não há pagamento antecipado neste cenário.';
    return 'A estimativa reúne salários, 13º, adicional de férias, encargos e benefícios informados para o regime selecionado.';
  }
  private amortizationExtrasSummary(): string {
    const lump = parseFinanceField(this.values.extraLump ?? '0', 'R$');
    const monthly = parseFinanceField(this.values.extraMonthly ?? '0', 'R$');
    const month = this.values.extraMonth || '1';
    const oneTime = Number.isFinite(lump) && lump > 0 ? `${money(lump)} uma vez no mês ${month}` : 'nenhum pagamento único';
    const recurring = Number.isFinite(monthly) && monthly > 0 ? `${money(monthly)} a mais por mês` : 'sem valor mensal adicional';
    return `${oneTime} · ${recurring}`;
  }
  private hasAmortizationExtras(out: Output | null = this.output): boolean {
    return out?.kind === 'amortization' && out.data.accelerated.rows.some(row => row.extra > 0);
  }
  private chartData(): { points: FinancePoint[]; a: string; b: string } | null {
    const out = this.output;
    if (!out) return null;
    if (out.kind === 'retirement') return null;
    if (out.kind === 'housing') return { points: out.data.points, a: 'Comprando: patrimônio líquido', b: 'Alugando: investimentos' };
    if (out.kind === 'amortization') return this.hasAmortizationExtras(out)
      ? { points: out.data.points, a: 'Sem antecipações', b: 'Com antecipações' }
      : null;
    if (out.kind === 'clt') return null;
    return null;
  }
  private renderChart(points: FinancePoint[], a: string, b: string) {
    if (!points.length) return nothing;
    const left = 17, top = 18, canvasWidth = this.graphWidth, width = Math.max(140, canvasWidth - 90), height = 188;
    const values = points.flatMap(point => [point.first, point.second]);
    const minimum = Math.min(0, ...values), maximum = Math.max(1, ...values);
    const gap = Math.max(1, maximum - minimum) * .1;
    const low = minimum - gap, high = maximum + gap, range = high - low;
    const lastPeriod = points.at(-1)!.period, firstPeriod = points[0].period;
    const px = (period: number) => left + (period-firstPeriod) / Math.max(1, lastPeriod-firstPeriod) * width;
    const py = (value: number) => top + (high-value) / range * height;
    const trace = (key: 'first' | 'second') => points.map(p => `${px(p.period).toFixed(2)},${py(p[key]).toFixed(2)}`).join(' ');
    const index = this.chartIndex < 0 ? points.length-1 : Math.min(this.chartIndex, points.length-1);
    const selected = points[index], cursorX = px(selected.period);
    const axis = this.kind === 'amortization' ? 'Mês' : this.kind === 'retirement' ? 'Idade' : 'Ano';
    const compact = (n: number) => 'R$ '+new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(n);
    const inspect = (event: PointerEvent) => {
      if (event.pointerType === 'touch' && event.type === 'pointermove') return;
      const graphic = event.currentTarget as SVGSVGElement, matrix = graphic.getScreenCTM();
      if (!matrix) return;
      const pt = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      const fraction = Math.max(0,Math.min(1,(pt.x-left)/width));
      const period = firstPeriod + fraction*(lastPeriod-firstPeriod);
      let closest = 0;
      for(let i=1;i<points.length;i++)
        if(Math.abs(points[i].period-period)<Math.abs(points[closest].period-period))closest=i;
      if (closest !== this.chartIndex) this.chartIndex = closest;
    };
    return html`<div class="extended-chart extended-chart-terminal">
      <div class="extended-chart-top">
        <div class="extended-chart-current"><span>${axis.toUpperCase()} ${selected.period} · COMPARAÇÃO</span>
          <strong>${money(selected.first)}</strong><small>${a}</small></div>
        <div class="extended-chart-secondary"><span>${b}</span><strong>${money(selected.second)}</strong></div>
      </div>
      <svg viewBox=${`0 0 ${canvasWidth} 252`} role="img" aria-label=${`Gráfico de evolução: ${a} versus ${b}`}
           preserveAspectRatio="xMidYMid meet" @pointermove=${inspect} @pointerdown=${inspect}>
        <title>Evolução comparativa dos cenários</title>
        <rect x=${left} y=${top} width=${width} height=${height} fill="transparent" style="pointer-events:all"></rect>
        ${Array.from({length:5},(_,i)=>low+(range*i)/4).map(value=>html`
          <line class="extended-gridline" x1=${left} x2=${left+width} y1=${py(value)} y2=${py(value)}></line>
          <text class="extended-chart-axis" x=${canvasWidth-10} y=${py(value)+4} text-anchor="end">${compact(value)}</text>`)}
        <polygon class="extended-area" points=${`${trace('first')} ${px(lastPeriod)},${top+height} ${px(firstPeriod)},${top+height}`}></polygon>
        <polyline class="extended-line-second" points=${trace('second')}></polyline>
        <polyline class="extended-line-first" points=${trace('first')}></polyline>
        <line class="extended-chart-cursor" x1=${cursorX} x2=${cursorX} y1=${top} y2=${top+height}></line>
        <circle class="extended-chart-point" cx=${cursorX} cy=${py(selected.first)} r="5"></circle>
        <circle class="extended-chart-point second" cx=${cursorX} cy=${py(selected.second)} r="4"></circle>
        <text class="extended-chart-axis" x=${left} y="239">${axis} ${firstPeriod}</text>
        <text class="extended-chart-axis" x=${left+width} y="239" text-anchor="end">${axis} ${lastPeriod}</text>
      </svg>
      <div class="extended-chart-legend"><span class="extended-legend-first">${a}</span><span class="extended-legend-second">${b}</span></div>
      <label class="extended-chart-scrub">Explorar ${this.kind === 'amortization' ? 'mês' : this.kind === 'retirement' ? 'idade' : 'ano'} a ${this.kind === 'amortization' ? 'mês' : this.kind === 'retirement' ? 'idade' : 'ano'}
        <input type="range" min="0" max=${points.length-1} step="1" .value=${String(index)}
          aria-label="Período exibido no gráfico"
          @input=${(event: Event)=>{this.chartIndex=Number((event.target as HTMLInputElement).value)}} />
      </label>
      ${this.kind === 'housing' ? html`<p class="housing-chart-explanation">Comprando: valor do imóvel menos a dívida, mais investimentos. Alugando: dinheiro que você investiu em vez de dar a entrada e pagar as taxas.</p>` : nothing}
    </div>`;
  }
  private tableData(): { heads: string[]; rows: string[][]; title: string } {
    const out = this.output;
    if (!out) return { heads: [], rows: [], title: '' };
    if (out.kind === 'retirement') return {
      title: 'Evolução da aposentadoria', heads: ['Mês','Idade','Aporte','Juros no mês','Total investido','Patrimônio'],
      rows: out.data.monthlyRows.map(r => [String(r.month), r.age.toLocaleString('pt-BR',{maximumFractionDigits:2}), money(r.deposit), money(r.interest), money(r.invested), money(r.balance)]),
    };
    if (out.kind === 'housing') return {
      title: 'Como os valores evoluem mês a mês',
      heads: ['Mês','Total se comprar','Investimentos se alugar','Parcela do imóvel','Aluguel do mês','Dívida ainda a pagar'],
      rows: out.data.monthlyRows.map(r => [String(r.month),money(r.buyWealth),money(r.rentWealth),money(r.payment),money(r.rentMonthly),money(r.loanBalance)]),
    };
    if (out.kind === 'amortization') {
      if (!this.hasAmortizationExtras(out)) return {
        title: 'Saldo devedor mês a mês', heads: ['Mês','Parcela','Juros','Amortização','Saldo devedor'],
        rows: out.data.baseline.rows.map(r => [String(r.month),money(r.payment),money(r.interest),money(r.amortization),money(r.balance)]),
      };
      return {
        title: 'Comparação com antecipações', heads: ['Mês','Parcela original','Pagamento total','Juros','Valor antecipado','Saldo original','Saldo com antecipações'],
        rows: out.data.accelerated.rows.map((r,i) => [
          String(r.month),money(out.data.baseline.rows[i]?.payment ?? 0),money(r.payment),
          money(r.interest),money(r.extra),money(out.data.baseline.rows[i]?.balance ?? 0),money(r.balance)
        ]),
      };
    }
    return {
      title: 'Evolução do custo CLT',
      heads: ['Mês','Salários','13º + férias','FGTS + encargos','Benefícios','Outros + reserva','Total do mês','Acumulado'],
      rows: out.data.monthlyRows.map(r => [
        String(r.month), money(r.salary), money(r.thirteenth+r.vacationBonus),
        money(r.fgts+r.employerCharges), money(r.benefits),
        money(r.other+r.contingency), money(r.total),money(r.cumulative)
      ]),
    };
  }
  private details() {
    const out = this.output;
    if (!out) return nothing;
    if (out.kind === 'retirement') return html`<p class="extended-detail">Renda desejada em valores de hoje: <strong>${money(out.data.requestedIncomeToday)}/mês</strong>. Renda necessária na data futura, corrigida pela inflação: <strong>${money(out.data.futureMonthlyIncome)}/mês</strong>. Capacidade projetada em valores de hoje: <strong>${money(out.data.projectedMonthlyIncomeToday)}/mês</strong>. ${out.data.gap > 0 ? html`Faltariam <strong>${money(out.data.gap)}</strong> para a meta.` : html`Meta de patrimônio atingida ou superada sob as premissas informadas.`}</p>`;
    if (out.kind === 'housing') return html`<div class="housing-explainer extended-detail">
      <div class="housing-explainer-header"><strong>Entenda de onde vem esse dinheiro</strong>
        <span>Valores da simulação de ${out.data.comparisonYears} ${out.data.comparisonYears === 1 ? 'ano' : 'anos'}</span>
      </div>
      <div class="housing-explainer-grid">
        <section class="housing-explainer-group" aria-label="Quanto você gastaria para comprar hoje">
          <h3>Se você comprar hoje</h3>
          <dl>
            <div><dt>Entrada (vira parte do imóvel)</dt><dd>${money(out.data.downPayment)}</dd></div>
            <div><dt>Documentação e taxas (despesa)</dt><dd>${money(out.data.buyingFees)}</dd></div>
            <div class="housing-explainer-total"><dt>Dinheiro que sai do bolso</dt><dd>${money(out.data.initialCash)}</dd></div>
          </dl>
          <p>A entrada não desaparece: ela representa sua parte inicial no imóvel. Esse valor <strong>não é dinheiro disponível na conta</strong>.</p>
        </section>
        <section class="housing-explainer-group" aria-label="O que acontece se você alugar">
          <h3>Se você continuar alugando</h3>
          <dl>
            <div><dt>Entrada e taxas que não foram pagas</dt><dd>${money(out.data.initialCash)}</dd></div>
            <div><dt>Esse valor começa investido</dt><dd>${money(out.data.initialCash)}</dd></div>
            <div class="housing-explainer-total"><dt>Investimentos ao final</dt><dd>${money(out.data.rentWealth)}</dd></div>
          </dl>
          <p>Além do valor inicial, são investidas as diferenças mensais de custo quando alugar sai mais barato.</p>
        </section>
      </div>
      <details class="housing-breakdown">
        <summary>Como chegamos ao total de quem compra?</summary>
        <dl>
          <div><dt>Valor estimado do imóvel ao final</dt><dd>${money(out.data.projectedHomeValue)}</dd></div>
          <div><dt>Menos: dívida restante com o banco</dt><dd>− ${money(out.data.remainingLoan)}</dd></div>
          <div><dt>Mais: investimentos acumulados pelo comprador</dt><dd>+ ${money(out.data.buyersInvestments)}</dd></div>
          <div class="housing-explainer-total"><dt>Seu patrimônio total comprando</dt><dd>${money(out.data.buyWealth)}</dd></div>
        </dl>
      </details>
    </div>`;
    if (out.kind === 'amortization') return this.hasAmortizationExtras(out)
      ? html`<details class="extended-result-details"><summary>Comparar com o contrato original</summary><p>Sem antecipações: <strong>${money(out.data.baseline.totalInterest)}</strong> em juros e ${out.data.baseline.rows.length} parcelas. Com os valores antecipados: <strong>${money(out.data.accelerated.totalInterest)}</strong> em juros e ${out.data.accelerated.rows.length} parcelas.</p></details>`
      : html`<details class="extended-result-details"><summary>Como a parcela reduz a dívida</summary><p>Em cada mês, a parcela cobre os juros do saldo atual e o restante reduz o principal. Os campos de antecipação simulam pagamentos além da parcela normal.</p></details>`;
    return html`<div class="extended-detail"><p>Equipe de <strong>${out.data.employees} ${out.data.employees===1?'pessoa':'pessoas'}</strong> · Custo equivalente a <strong>${out.data.multiplier.toLocaleString('pt-BR',{maximumFractionDigits:2})}×</strong> o salário mensal por funcionário. Custo por pessoa: <strong>${money(out.data.averageMonthlyCost)}/mês</strong>.</p>
      <details class="extended-cost-breakdown"><summary>Ver composição do custo do primeiro ano por funcionário</summary>
        <div class="table-scroll" role="region" tabindex="0" aria-label="Composição anual dos custos CLT">
          <table><thead><tr><th scope="col">Componente</th><th scope="col">Valor anual</th></tr></thead>
          <tbody>${out.data.parts.map(p=>html`<tr><th scope="row">${p.label}</th><td>${money(p.amount)}</td></tr>`)}</tbody></table>
        </div>
      </details>
      <p>INSS e IRRF retidos do trabalhador não são novos custos patronais. FGTS, CPP e terceiros dependem do enquadramento; a reserva gerencial é opcional.</p></div>`;
  }
  render() {
    const config = configurations[this.kind];
    const chart = this.chartData();
    const table = this.tableData();
    const rows = table.rows.slice(this.tablePage * 12, this.tablePage * 12 + 12);
    const goal = this.goalPreview();
    const lumpAmortization = parseFinanceField(this.values.extraLump ?? '', 'R$');
    const hasLumpAmortization = Number.isFinite(lumpAmortization) && lumpAmortization > 0;
    return html`<div class="ws-page-heading"><h1>${config.title}</h1></div>
      <panel-workspace fixed-layout .area=${`calculator-${this.kind}`} .panels=${[
        { id:'form', title:'Simulação', required:true, essential:true, size:'small', resizable:false, role:'form' },
        { id:'empty', title:'Resultados', required:true, available:!this.output, size:'medium', resizable:false },
        { id:'summary', title:'Resumo', essential:true, available:!!this.output, size:'medium' },
        { id:'chart', title:'Evolução', essential:true, available:!!chart, size:'medium' },
        { id:'table', title:table.title, available:!!this.output, size:'large' },
      ]}>
        <section slot="form" class="workspace-panel simulation-panel">
          <div class="panel-heading"><h2>Simulação</h2></div>
          <form novalidate @field-input=${this.change} @submit=${this.calculate}>
            ${this.kind === 'retirement' ? html`<div class="retirement-intent" role="group" aria-label="Como planejar a aposentadoria">
              <button type="button" class="retirement-mode-button" aria-pressed=${this.retirementMode==='goal'} @click=${()=>this.changeRetirementMode('goal')}>Quero receber uma renda</button>
              <button type="button" class="retirement-mode-button" aria-pressed=${this.retirementMode==='contribution'} @click=${()=>this.changeRetirementMode('contribution')}>Quero testar um aporte</button>
            </div>
            ${goal ? html`<div class="retirement-goal-preview" aria-live="polite"><span>APORTE MENSAL PARA SUA RENDA DESEJADA</span>
              <strong>${money(goal.requiredMonthlyContribution)}<small>/mês</small></strong>
              <p>Meta de ${money(goal.targetAssets)} aos ${this.values.retirementAge} anos, com o patrimônio e as taxas informadas.</p></div>` : nothing}` : nothing}
            ${this.kind === 'clt' ? html`<label class="extended-select">Regime tributário
              <select .value=${this.regime} @change=${this.selectRegime}>
                <option value="general">Regime geral / lucro presumido ou real</option>
                <option value="simples">Simples Nacional — outros anexos</option>
                <option value="annex4">Simples Nacional — Anexo IV</option>
              </select></label>
              <p class="clt-regime-note">${this.regime === 'annex4'
                ? 'No Anexo IV, a CPP fica fora do DAS. O preset usa valores iniciais editáveis; confira o enquadramento da empresa.'
                : this.regime === 'simples'
                  ? 'Nos demais anexos, a CPP geralmente compõe o DAS. O simulador não calcula o DAS, que depende da receita.'
                  : 'Alíquotas de folha são exemplos editáveis e variam conforme a atividade e o enquadramento.'}</p>
              <details class="clt-tax-glossary"><summary>Entender os encargos</summary>
                <dl>
                  <div><dt>CPP / INSS patronal</dt><dd>Contribuição da empresa sobre a folha. Em geral integra o DAS nos demais anexos do Simples; no Anexo IV, é recolhida fora do DAS.</dd></div>
                  <div><dt>RAT/FAP</dt><dd>Encargo ligado aos riscos do trabalho. A taxa efetiva depende da atividade e do FAP da empresa.</dd></div>
                  <div><dt>Terceiros</dt><dd>Contribuições para outras entidades e fundos; incidência e percentual dependem do enquadramento.</dd></div>
                  <div><dt>FGTS</dt><dd>Depósito devido pelo empregador sobre a remuneração; não é desconto do salário do trabalhador.</dd></div>
                  <div><dt>IRRF e INSS do trabalhador</dt><dd>Valores descontados do empregado, não são novos custos patronais e não entram nesta simulação.</dd></div>
                </dl>
                <p>Este modelo estima custos da folha. Não calcula o DAS do Simples Nacional nem substitui a classificação tributária e previdenciária da empresa.</p>
                <a href="https://www.gov.br/receitafederal/pt-br/assuntos/orientacao-tributaria/cobrancas-e-intimacoes/contribuicao-previdenciaria-anexo-iv-do-simples-nacional" target="_blank" rel="noopener noreferrer">Receita Federal: contribuição previdenciária no Anexo IV</a>
              </details>` : nothing}
            ${this.kind === 'housing' ? html`<div class="extended-select-grid">
              <label class="extended-select">Como serão as parcelas do financiamento?
                <select .value=${this.system} @change=${this.selectSystem}><option value="price">PRICE — parcela aproximadamente fixa</option><option value="sac">SAC — parcela vai diminuindo</option></select>
              </label>
            </div>` : nothing}
            ${this.kind === 'amortization' ? html`<label class="extended-select">Sistema de amortização
              <select .value=${this.system} @change=${this.selectSystem}><option value="price">PRICE — parcela aproximadamente fixa</option><option value="sac">SAC — parcela vai diminuindo</option></select>
            </label><p class="amortization-core-note">A parcela normal já contém amortização do saldo. Os campos recolhidos tratam somente de pagamentos antecipados.</p>` : nothing}
            ${this.kind === 'amortization' ? html`<div class="unit-controls single-unit" @unit-change=${this.changeAmortizationPeriod}>
              <unit-select label="Prazo informado em" name="term" .value=${this.amortizationPeriodUnit} .options=${[['months','Meses'],['years','Anos']]}></unit-select>
            </div>` : nothing}
            <div class="form-grid finance-extended-fields">${config.fields.filter(f =>
              !f.advanced || (this.kind==='retirement' && f.key==='monthlyContribution' && this.retirementMode==='contribution')
            ).map(f => this.renderField(f))}</div>
            ${config.fields.some(f => f.advanced) ? html`<details class="extended-advanced" ?open=${this.advancedOpen || Object.keys(this.errors).some(k => config.fields.find(f => f.key === k)?.advanced)} @toggle=${(e: Event) => { this.advancedOpen = (e.currentTarget as HTMLDetailsElement).open; }}>
              <summary>${this.kind === 'amortization' ? html`Pagamentos antecipados (opcional)<span>${this.amortizationExtrasSummary()}</span>` : 'Parâmetros avançados'}</summary>
              ${this.kind === 'amortization' ? html`<p class="amortization-optional-note">Informe apenas valores que pretende pagar além da parcela normal.</p><label class="extended-select amortization-mode">Usar antecipação para
                <select .value=${this.mode} @change=${this.selectMode}><option value="term">Reduzir prazo</option><option value="payment">Reduzir parcelas</option></select>
              </label>` : nothing}
              <div class="form-grid finance-extended-fields">${config.fields.filter(f => f.advanced &&
                !(this.kind==='retirement' && f.key==='monthlyContribution') &&
                !(this.kind==='amortization' && f.key==='extraMonth' && !hasLumpAmortization)
              ).map(f => this.renderField(f))}</div>
            </details>` : nothing}
            ${this.kind === 'housing' ? html`<p class="housing-input-help"><strong>Prazo do financiamento</strong> é quando você termina de pagar o banco. <strong>Anos da comparação</strong> é só até quando quer analisar as duas opções.</p>` : nothing}
            <p class="form-note extended-note">${config.note}</p>
            <div class="form-bottom"><button type="submit" class="button primary">${config.button}</button></div>
            ${this.error ? html`<p class="message error" role="alert">${this.error}</p>` : nothing}
          </form>
        </section>
        <section slot="empty" class="workspace-panel calculator-empty" aria-live="polite"><div><h2>Resultados</h2><p>Preencha os campos e simule.</p></div></section>
        <section slot="summary" class="workspace-panel" aria-live="polite">
          ${this.output ? html`<div class="section-heading result-heading"><h2>Resultados</h2><span class="result-status ${this.stale ? 'stale':''}">${this.stale ? 'Parâmetros alterados. Simule novamente.' : 'Simulação concluída'}</span></div>
            ${this.kind === 'housing' && this.stale ? html`<p class="housing-stale-warning" role="status">Você mudou os valores. Os resultados abaixo ainda são da simulação anterior. Clique em <strong>Comparar cenários</strong> para atualizá-los.</p>` : nothing}
            <div class="metrics-grid">${this.summary().map((m,i) => html`<article class="metric-card ${i === 0 ? 'accent':''}"><div class="metric-label">${m.label}</div><strong>${m.unit === 'meses' ? `${m.amount} meses` : money(m.amount)}</strong>${m.detail ? html`<p>${m.detail}</p>` : nothing}</article>`)}</div>
            <p class="result-explanation">${this.resultExplanation()}</p>
            ${this.kind === 'amortization' ? this.details() : html`<details class="extended-result-details">
              <summary>${this.kind === 'retirement' ? 'Ver detalhes da projeção' : this.kind === 'housing' ? 'Ver composição dos cenários' : 'Ver composição do custo'}</summary>
              ${this.details()}
            </details>`}` : nothing}
        </section>
        <section slot="chart" class="workspace-panel">${chart ? this.renderChart(chart.points, chart.a, chart.b) : nothing}</section>
        <section slot="table" class="workspace-panel">
          ${this.output ? html`<details class="results-details extended-schedule-details">
            <summary><span class="summary-title">Ver evolução mês a mês</span><span>${table.rows.length} meses</span><span class="details-chevron">${icon('chevron')}</span></summary>
            <div class="extended-table">
            <div class="extended-table-top"><h2>${table.title}</h2></div>
            <div class="table-scroll" role="region" tabindex="0" aria-label=${table.title}><table><thead><tr>${table.heads.map(h => html`<th scope="col">${h}</th>`)}</tr></thead>
              <tbody>${rows.map((row,i) => html`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(cell => html`<td>${cell}</td>`)}</tr>`)}</tbody></table></div>
            <year-navigation .year=${this.tablePage + 1} .years=${Math.ceil(table.rows.length / 12)}
              @year-change=${(event:CustomEvent<number>)=>this.tablePage=event.detail-1}></year-navigation>
            </div>
          </details>` : nothing}
          ${this.output ? html`<details class="extended-result-details extended-limitations">
            <summary>Limites da simulação</summary>
            <p class="extended-disclosure">${this.kind === 'retirement' ? 'Projeção sem impostos, taxas e volatilidade; taxa de retirada é hipótese, não garantia de renda.' : this.kind === 'housing' ? 'A comparação usa valores estimados. Não inclui custos de venda, imposto sobre lucro na venda, gastos comuns às duas opções nem impostos sobre rendimentos dos investimentos. O dinheiro do imóvel não está disponível como saldo bancário.' : this.kind === 'amortization' ? 'Não inclui seguros, correção por TR/IPCA, tarifas, CET, multas ou mudanças contratuais. Confirme as regras da instituição.' : 'Estimativa sem custos de rescisão, adicionais por categoria, horas extras e convenções coletivas. Benefícios são tratados como não salariais; ajuste o cenário conforme sua empresa.'}</p>
          </details>` : nothing}
        </section>
      </panel-workspace>`;
  }
}
