const fs=require('node:fs'),path=require('node:path');
let dir=path.join(__dirname,'assets','cards');fs.mkdirSync(dir,{recursive:true});
for(let [name,light,mid,dark] of [['gold','#fff2a7','#d7a73d','#775016'],['silver','#f0f5ff','#a6b4c7','#566477'],['bronze','#ffdbad','#c57c49','#743e26']]){
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 330">
 <defs><linearGradient id="metal" x2=".8" y2="1"><stop stop-color="${light}"/><stop offset=".38" stop-color="${mid}"/><stop offset=".62" stop-color="${light}"/><stop offset=".73" stop-color="${dark}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
 <pattern id="brush" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(43)"><path d="M0 0V5" stroke="${dark}" stroke-opacity=".26" stroke-width="1.4"/></pattern>
 <clipPath id="shield"><path d="M13 39Q29 38 36 24Q120 -9 204 24Q211 38 227 39V276Q225 298 188 303Q147 307 120 324Q93 307 52 303Q15 298 13 276Z"/></clipPath></defs>
 <g clip-path="url(#shield)"><path fill="url(#metal)" d="M0 0H240V330H0Z"/><path fill="url(#brush)" d="M0 0H240V216H0Z"/>
 <path d="M-10 196 242 36 227 102 35 207Z" fill="${light}" opacity=".56"/><path d="M-10 209 226 181 248 121 212 192 25 218Z" fill="${dark}" opacity=".48"/>
 <path d="M0 219H240" stroke="${light}" stroke-width="3"/><path d="M0 222H240V330H0Z" fill="${mid}" opacity=".55"/></g>
 <path d="M13 39Q29 38 36 24Q120 -9 204 24Q211 38 227 39V276Q225 298 188 303Q147 307 120 324Q93 307 52 303Q15 298 13 276Z" fill="none" stroke="${light}" stroke-width="3"/>
 </svg>`;
 fs.writeFileSync(path.join(dir,name+'.svg'),svg);
}
fs.writeFileSync(path.join(dir,'future-stars.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 330">
 <defs><linearGradient id="rim" x2=".8" y2="1"><stop stop-color="#d9efff"/><stop offset=".22" stop-color="#a573ff"/><stop offset=".48" stop-color="#62e9ff"/><stop offset=".7" stop-color="#e4a7ff"/><stop offset="1" stop-color="#6575ff"/></linearGradient>
 <radialGradient id="bg"><stop stop-color="#632b99"/><stop offset="1" stop-color="#120e2a"/></radialGradient>
 <linearGradient id="chrome" x2=".9" y2="1"><stop stop-color="#adf5ff"/><stop offset=".24" stop-color="#fff3fd"/><stop offset=".4" stop-color="#723ae2"/><stop offset=".59" stop-color="#172950"/><stop offset=".72" stop-color="#ffbaed"/><stop offset=".84" stop-color="#65dfff"/><stop offset="1" stop-color="#26124d"/></linearGradient>
 <clipPath id="s"><path d="M12 38Q41 40 67 19Q94 5 108 20L120 7 132 20Q146 5 173 19Q199 40 228 38L224 278Q221 301 184 304Q144 308 120 324Q96 308 56 304Q19 301 16 278Z"/></clipPath></defs>
 <g clip-path="url(#s)"><path d="M0 0H240V330H0Z" fill="url(#bg)"/>
 <g fill="none" stroke="#8e63e9" opacity=".35"><path d="M0 155 240 71M0 174 240 94M0 201 240 110M15 30 200 204M0 60 152 205"/></g>
 <path d="M27 193 178 15 214 179 123 209Z" fill="url(#chrome)" stroke="#b0baff" stroke-width="2"/>
 <path d="M27 193 178 15 144 121Z" fill="#b2e9ff" opacity=".72"/><path d="M178 15 214 179 144 121Z" fill="#502596"/><path d="M144 121 214 179 123 209Z" fill="url(#chrome)"/>
 <path d="M27 193 144 121 123 209Z" fill="#322052"/><path d="M37 190 144 121 178 15M48 190 158 150 208 178M62 182 157 170 198 185" fill="none" stroke="#e0cfff" stroke-width="2" opacity=".8"/>
 <g fill="url(#chrome)"><path d="m42 67 13-12-3 19Z"/><path d="m70 92 8-13 5 12Z"/><path d="m92 45 9-6 3 12Z"/><path d="m200 73 11 8-9 8Z"/></g>
 <path d="M0 220Q120 203 240 220V330H0Z" fill="#19102f" opacity=".88"/><path d="M12 221Q120 207 228 221" fill="none" stroke="#ac83ff" stroke-width="2"/></g>
 <path d="M12 38Q41 40 67 19Q94 5 108 20L120 7 132 20Q146 5 173 19Q199 40 228 38L224 278Q221 301 184 304Q144 308 120 324Q96 308 56 304Q19 301 16 278Z" fill="none" stroke="url(#rim)" stroke-width="5"/>
 <path d="M17 45 21 275Q24 294 58 298Q98 301 120 317Q142 301 182 298Q216 294 219 275L223 45" fill="none" stroke="#c6aaff" stroke-width="1.5"/>
 </svg>`);
