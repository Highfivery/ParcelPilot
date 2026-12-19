const paths={
'Monthly challenges':'M6 3h12v5a6 6 0 0 1-12 0V3ZM6 5H2v2q0 5 6 5M18 5h4v2q0 5-6 5M12 14v4m-4 3h8m-6-3h4l2 3H8z',
Overview:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
'Goal planner':'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 8-8m-2 2V2l-3 3v4h4l3-3Z',
'Purchase lab':'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
Purchases:'M5 3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2zM9 10h6M9 14h4',
'Boost tiers':'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
settings:'M4 6h4m4 0h8M4 18h8m4 0h4M4 12h10m4 0h2M8 4h4v4H8zM14 10h4v4h-4zM12 16h4v4h-4z',
help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3q-1 0-1 2m0 3h.01',
bolt:'M14 2 4 14h7l-1 8 10-13h-7z',diamond:'M2 9l5-5h10l5 5-10 12zM2 9h20M8 9l4 12 4-12-4-5z',
badge:'M5 3h14v18l-7-4-7 4zM9 8h6M9 11h4',coin:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 16l4-9 4 9m-7-2h6',
down:'M6 9l6 6 6-6',check:'m4 12 5 5L20 6',edit:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4',close:'M6 6l12 12M6 18 18 6'}
function icon(id){return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[id]}"/></svg>`}
const palette=[['#9ee973','#53c567','#219671','#396252'],['#97e8ff','#4ab7fa','#3478d4','#4057a8'],['#e0abff','#b16af7','#8545da','#53439c'],['#ffe580','#ffaf3c','#e47920','#a45136']]
function pine(x,y,size,i){
 const [a,b,c,d]=palette[i]
 return `<g transform="translate(${x} ${y}) scale(${size})"><ellipse rx="15" ry="5" fill="#1f296e" opacity=".18"/><path fill="#83503d" d="M-3 1v-17h6V1z"/>${[0,1,2].map(k=>`<g transform="translate(0 ${-k*12-11}) scale(${1-k*.16})"><path fill="${k===2?a:b}" d="M0-29 17 0 0 7-17 0Z"/><path fill="${k===2?b:c}" d="M0-29 17 0 0 7Z"/><path fill="${d}" opacity=".3" d="M-17 0 0-4 17 0 0 7Z"/></g>`).join('')}</g>`
}
function tile(i,large=false){
 const [a,b,c,d]=palette[i]
 return `<g><path fill="#965948" d="M-52 0 0 23 52 0V19L0 44-52 19Z"/><path fill="#673d42" d="M0 23 52 0V19L0 44Z"/><path fill="#d98e61" d="M-46 11l9 4v7l-9-4zm23 12 6 3v6l-6-3z"/><path fill="${b}" d="M-52 0 0 23 52 0V9L0 34-52 9Z"/><path fill="${c}" d="M0 23 52 0V9L0 34Z"/><path fill="${a}" d="M-52 0 0-24 52 0 0 25Z"/><path fill="${b}" opacity=".48" d="m-32 0 7-3 7 3-7 3zm23 12 6-3 6 3-6 3zm28-12 8-4 8 4-8 4z"/>${large?'':pine(-6,4,.94,i)+pine(16,7,.56,i)+pine(-24,6,.38,i)}</g>`
}
function island(){return `<svg class="island" viewBox="0 0 320 258" aria-hidden="true">
<ellipse cx="165" cy="230" rx="92" ry="12" fill="#3521a4" opacity=".25"/>
<g class="floating"><g transform="translate(162 148) scale(2.15)">${tile(0,true)}</g>
<path fill="#ffe09a" d="m170 152-17 11 9 10-21 16 17 8 23-22-6-11 9-9z"/>
${pine(120,130,1.42,0)+pine(91,151,1,0)+pine(147,127,1,0)+pine(221,144,1.2,0)+pine(241,151,.74,0)}
<path fill="#fdbe78" d="m142 121 38-15 28 16v28l-37 17-29-14z"/><path fill="#fff5d5" d="m142 121 14-31 15 44v33l-29-14z"/>
<path fill="#f45b45" d="m136 125 19-37 38-15 23 46-41 19-20-40-14 29z"/><path fill="#c73b46" d="m155 88 23 45 38-17v6l-41 19-20-41-14 29-6-3z"/>
<path fill="#653e50" d="m150 157v-23l11 5v23zm31-15 16-7v13l-16 7z"/><path fill="#fff9af" d="m183 143 5-2v9l-5 2zm7-3 5-2v9l-5 2z"/>
<path stroke="#423068" stroke-width="3" d="M184 87V30"/><path fill="#ffcc50" d="M185 30q16 10 34 4l-6 10 7 10q-18 6-35-4z"/>
${pine(121,163,.64,0)+pine(202,166,.58,0)}
</g></svg>`}
