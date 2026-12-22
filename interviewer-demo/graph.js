import {tool} from '@langchain/core/tools';
import {Annotation, StateGraph, START, END} from '@langchain/langgraph';
import {z} from 'zod';
import orders from './safe-orders.json' with { type: 'json' };

const lookup = tool(async ({id}) => orders[id] ?? null, {
  name:'lookup_demo_order',
  description:'Find the status and membership tier for a fictional order.',
  schema:z.object({id:z.string()})
});
const state = Annotation.Root({
  id:Annotation(), days:Annotation(), inspect:Annotation(), order:Annotation(), decision:Annotation()
});
export const graph = new StateGraph(state)
  .addNode('lookup',async s => ({order:await lookup.invoke({id:s.id})}))
  .addNode('review',()=>({decision:['Manual review','Delivery or item condition needs confirmation.','Check with support before confirming eligibility. No return was created.']}))
  .addNode('policy',s=>{
    const plus = s.order.membership_tier === 'trailplus';
    const days = plus ? 45 : 30;
    return {decision:[s.days <= days ? 'Within return window' : 'Outside return window',
      (plus?'TrailPlus':'Standard')+' · '+days+' calendar days from delivery. Request on day '+s.days+'.',
      'Source: '+(plus?'TrailPlus membership § Return window':'Returns policy § Standard window')+'. Final sale exclusions and condition checks still apply.']};
  })
  .addEdge(START,'lookup')
  .addConditionalEdges('lookup',s=>s.inspect || s.order?.status !== 'delivered' ? 'review':'policy')
  .addEdge('policy',END).addEdge('review',END).compile();
