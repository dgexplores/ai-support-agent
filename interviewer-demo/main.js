import {graph} from './graph.js';
const el = id => document.getElementById(id);
function show(title, why, next) {
  el('result').textContent = title;
  el('why').textContent = why;
  el('next').textContent = next;
  if (innerWidth < 740) document.querySelector('aside').scrollIntoView({block:'nearest'});
}
el('go').onclick = async () => {
  if (!el('days').value || !el('days').reportValidity()) return;
  const output = await graph.invoke({id:el('order').value,days:Number(el('days').value),inspect:el('condition').selectedIndex===1});
  show(...output.decision);
};

async function quality() {
  const runs = await (await fetch('quality.json')).json();
  for (const r of runs) el('query').add(new Option(r.query));
  let omit = false;
  function render() {
    const run = runs[el('query').selectedIndex];
    const sources = run.sources.filter(id=>!omit || id!==run.reference);
    const recall = omit ? 0 : run.recall;
    const precision = omit ? 0 : run.precision;
    el('metrics').textContent = 'Recall '+Math.round(recall*100)+'% · Precision '+Math.round(precision*100)+'%';
    el('sources').textContent = 'Expected policy · '+run.reference+'\nRetrieved · '+(sources.join(', ') || 'None');
    el('trace').textContent = omit ? 'Simulated miss. Restore the reference to see the measured result.' : 'Local trace · '+run.trace;
    el('omit').textContent = omit ? 'Restore reference' : 'Remove reference';
  }
  el('query').onchange = ()=>{omit=false;render();};
  el('omit').onclick = ()=>{omit=!omit;render();};
  el('omit').disabled=false;
  render();
}
quality().catch(()=>{el('metrics').textContent='Unable to load results. Reload to retry.';});
