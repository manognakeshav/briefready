/** Small original interface illustrations. */
export function Brand() {
  return <svg width="37" height="37" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect x="3" y="7" width="26" height="30" rx="7" transform="rotate(-9 3 7)" fill="#ab9aff"/>
    <rect x="8" y="2" width="29" height="34" rx="8" fill="#5941db"/>
    <path d="M16 12h13M16 17h6" stroke="white" strokeWidth="2.3" strokeLinecap="round"/>
    <path d="m17 24 4 4 8-9" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

function Loaf({ x, y }: {x: number; y: number}) {
  return <g transform={"translate("+x+" "+y+")"} strokeWidth="1.25">
    <path d="M0 0c-1-13 21-13 21 0z" fill="#e89847"/>
    <path d="m5-7 3 4m2-6 3 5m2-4 3 4" stroke="#ffe3a4"/>
  </g>;
}

export function Bakery() {
  return <svg className="bakery" viewBox="0 0 420 200" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
    <defs>
      <linearGradient id="glass" x1="0" x2="0.7" y1="0" y2="1"><stop stopColor="#9688df"/><stop offset="1" stopColor="#c5c1ff"/></linearGradient>
      <linearGradient id="sunset" x1="0" x2=".6" y1="0" y2="1"><stop stopColor="#fff8df"/><stop offset="1" stopColor="#ffddbe"/></linearGradient>
      <path id="cloud" d="M0 14c2-6 7-8 13-7 3-10 18-9 21 1 4-3 12 0 12 6Z" fill="#fff" opacity=".76"/>
      <path id="star" d="M0-7C1-2 2-1 6 0 2 1 1 2 0 7-1 2-2 1-6 0-2-1-1-2 0-7Z" />
    </defs>
    <circle cx="291" cy="119" r="105" fill="url(#sunset)" opacity=".75"/>
    <use href="#cloud" transform="translate(130 105) scale(1.3)"/><use href="#cloud" transform="translate(348 49) scale(1.24)"/>
    <use href="#cloud" transform="translate(50 142) scale(.88)"/>
    <use href="#star" fill="#7968e0" transform="translate(167 80) scale(.75)"/>
    <use href="#star" fill="#fff" transform="translate(192 50)"/>
    <use href="#star" fill="#ffac51" transform="translate(343 28) scale(.81)"/>
    <path d="M0 182c81-3 89-24 140-20 62 5 132-4 280-46v84H0Z" fill="#cec6fa"/>
    <g fill="#bbb0f1"><path d="M0 189q-3-11 12-12 0-17 17-15c1-13 19-10 19 2q13-3 14 10 16-7 18 15ZM130 189V134h12v-8h13v8h15v55Zm203 0V116h13v-8h20v8h18v73Zm55 0V96h10v-5h14v5h8v93Z"/></g>
    <path d="M0 187h420v13H0Z" fill="#b9acf4"/>
    <ellipse cx="256" cy="189" rx="148" ry="6" fill="#9282db" opacity=".54"/>
    <g stroke="#443672" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
      <g stroke="#7363bb" strokeWidth="1.6"><path d="M355 187q-9-22 18-28c-5-20 20-26 26-13 4-26 27-22 31-11v52" fill="#9c8cdf"/>
      <path d="M88 188c-12-15 5-27 19-22-2-30 34-33 40-9 16-7 31 11 25 30Z" fill="#aa9ae9"/>
      <path d="m108 179-3-5m13 3 3-5m275-12 4-7m-13 11-3-7M154 73l-5-4m5 11-8 1m223-9 7-6m-6 13 10-1" fill="none"/></g>
      <path d="M176 59h169v127H176Z" fill="#ffefd5"/>
      <path d="M178 73h164v33H178z" fill="#efc397" stroke="none"/>
      <path d="M174 42h173v26H174Z" fill="#ffe2ad"/><path d="M170 37h181v8H170Z" fill="#9380e9"/>
      <path d="M170 185h182v5H170z" fill="#7e67c9"/>
      <path d="M175 181h170v5H175z" fill="#b0a2ed"/>
      <path d="M187 99h87v64h-87Z" fill="url(#glass)"/>
      <path d="m193 130 14-24h10l-18 30h-6Zm52 0 14-24h6l-18 30h-6Z" fill="#e1e0ff" opacity=".6" stroke="none"/>
      <g fill="#fff2c9" strokeWidth="1.7">
        <path d="M287 99h47v83h-47Z" fill="#907adc"/><path d="M292 105h37v53h-37Z" fill="url(#glass)"/>
        <path d="M292 164h37v13h-37Z" fill="#c4b4fa"/><path d="M289 144v6"/>
        <path d="m301 128 9-9 10 9"/><rect x="298" y="127" width="25" height="12" rx="2" transform="rotate(-6 310 132)"/>
      </g>
      <text x="310" y="135.3" transform="rotate(-6 310 132)" fontFamily="Arial,sans-serif" fontSize="6.7" fontWeight="bold" textAnchor="middle" fill="#443672" stroke="none">OPEN</text>
      <path d="M187 138h87v24h-87Z" fill="#ffe2b3" stroke="none"/>
      <path d="M187 138h87v24h-87ZM230 103v60M187 140h87"/>
      <Loaf x={193} y={139}/><Loaf x={243} y={139}/><Loaf x={202} y={159}/><Loaf x={236} y={159}/>
      <path d="M183 161h95v5h-95z" fill="#eaaa6c"/>
      <path d="M198 105v8l-6 7h14l-6-7m55-8v8l-6 7h14l-6-7" fill="#ffe392" strokeWidth="1.6"/>
      <path d="M175 65h171l10 23H165Z" fill="#fff6db"/>
      {Array.from({length: 9},(_,k)=><g key={k}>
        {k%2 === 0 && <path d={"M"+(176+k*18.8)+" 66h18.5l"+(k*2.23-6.7)+" 22h-21.2Z"} fill="#fa946d" stroke="none"/>}
        <path d={"M"+(165+k*21.22)+" 88h21.22v4a10.61 9 0 0 1-21.22 0Z"} fill={k%2?"#fff4cc":"#f37d61"} strokeWidth="1.8"/>
      </g>)}
      <path d="M175 65h171l10 23H165Z"/>
      <rect x="205" y="19" width="112" height="42" rx="10" fill="#8e78dc"/>
      <rect x="205" y="16" width="112" height="41" rx="10" fill="#ffefd4"/>
      <text x="261" y="48" fontFamily="Georgia,serif" fontWeight="bold" textAnchor="middle" fill="#483370" fontSize="17" letterSpacing="2" stroke="none">BAKERY</text>
      <g fill="#f5a044" strokeWidth="1.3"><path d="M244 33c2-13 30-14 34 0l-10-2h-14Z"/><path d="m253 24 2 8h11l3-8m-13-3 2 10h6l2-10q-6-2-10 0Z"/></g>
      <path d="M222 28h13m51 0h13" stroke="#e78b5d" strokeWidth="1.7"/>
      <path d="M152 158c-18-9-25-27-14-26q11 0 15 20c-8-28 2-41 8-31 5 9-2 24-4 33 15-34 28-15 0 5Z" fill="#4aad97"/>
      <path d="m141 159 4 26h20l3-26Z" fill="#ee8865"/><rect x="138" y="155" width="33" height="7" rx="2" fill="#ffb57d"/>
      <path d="m366 187-8-33h-20l-7 33h4l6-29h15l6 29Z" fill="#e89358"/>
      <path d="m331 148 29-2 6 37-32 1Z" fill="#ffc077"/><path d="m335 152 22-2 5 28-24 2Z" fill="#554780" strokeWidth="1.3"/>
      <path d="m341 168 13-1m-11 5 10-1m-11-8q5-10 11-1Z" stroke="#fff4cf" strokeWidth="1.2"/>
      <path d="M122 187h39m210 0h21" strokeWidth="1.4" stroke="#7965bd"/>
    </g>
  </svg>;
}

