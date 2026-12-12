// The empty hand and the read hand share an unmodified Solstice save.
// These are ordinary portable button inputs. Each hold is in 60 Hz ticks.
export const read=[[145,145,"D "],[185,260,"j"],[273,277,"f"],[343,344,"k"],[359,409,"j"],[440,501,"W"],[507,507,"D "],[529,530,"f"],[625,626,"k"],[652,721,"j"],[727,733,"f"],[758,758,"k"],]
export const stand=[[1,3600,'j']]
export function press(script,frame){
  const buttons=script.filter(([start,last])=>start<=frame&&last>=frame).map(v=>v[2]).join('')
  const taps=script.filter(([start])=>start===frame).map(v=>v[2]).join('')
  const dx=+buttons.includes('D')-buttons.includes('A')
  const dy=+buttons.includes('S')-buttons.includes('W')
  return {dx,dy,run:buttons.includes('+'),strike:taps.includes('j'),held:buttons.includes('j'),
    dash:taps.includes(' '),mirror:taps.includes('k'),flare:taps.includes('f'),mend:taps.includes('r')}
}
