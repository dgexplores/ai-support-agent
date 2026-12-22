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
