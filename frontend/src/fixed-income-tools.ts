import {project,validateInvestment,type Investment} from './fixed-income';
/** Same cash flows, taxes, capitalization and costs as project(); no new tax rule. */
export function equivalentCDI(source:Investment,target:Investment){
 if(!['cdb','lci','lca'].includes(source.product)||!['cdb','lci','lca'].includes(target.product)||source.indexation!=='cdi'||target.indexation!=='cdi')throw Error('Compare CDB, LCI ou LCA indexados ao CDI.');
 if(source.amount!==target.amount||source.start!==target.start||source.maturity!==target.maturity||source.cdi!==target.cdi)throw Error('Use capital, datas e CDI iguais.');
 if(source.cdi<=0)throw Error('Informe CDI positivo para uma solução única.');
 const original=project(source),goal=original.final.net;if(!Number.isFinite(goal))throw Error('As premissas excedem o limite numérico da projeção.');let low=0,high=1000;
 const net=(percentage:number)=>project({...target,percentage}).final.net;
 if(goal<net(low)-.005||goal>net(high)+.005)throw Error('Não há solução entre 0 e 1.000% do CDI.');
 for(let i=0;i<60;i++){const mid=(low+high)/2;if(net(mid)<goal)low=mid;else high=mid}
 const percentage=(low+high)/2,result=project({...target,percentage});
 return {percentage,original,result,difference:result.final.net-goal};
}
